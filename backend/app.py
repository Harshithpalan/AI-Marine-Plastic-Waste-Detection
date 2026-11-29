from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import os
import cv2
import numpy as np
from ultralytics import YOLO
import json
from datetime import datetime
import uuid

app = Flask(__name__)
CORS(app)

# Configuration
UPLOAD_FOLDER = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'uploads')
STATIC_FOLDER = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'static')
LOGS_FOLDER = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'logs')

os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(STATIC_FOLDER, exist_ok=True)
os.makedirs(LOGS_FOLDER, exist_ok=True)

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max file size

# Load YOLO model (using a pre-trained model)
# Note: This will download the model on first run
model = None

def load_model():
    global model
    if model is None:
        print("Loading YOLO model...")
        # Using YOLOv8n (nano) for faster inference
        # For production, you might want to fine-tune on marine plastic dataset
        model = YOLO('yolov8n.pt')
        print("Model loaded successfully!")
    return model

# Statistics storage
STATS_FILE = os.path.join(LOGS_FOLDER, 'statistics.json')

def load_statistics():
    if os.path.exists(STATS_FILE):
        with open(STATS_FILE, 'r') as f:
            return json.load(f)
    return {
        'total_detections': 0,
        'total_images_processed': 0,
        'plastic_count': 0,
        'daily_stats': {},
        'recent_detections': []
    }

def save_statistics(stats):
    with open(STATS_FILE, 'w') as f:
        json.dump(stats, f, indent=2)

def update_statistics(detections, image_count=1):
    stats = load_statistics()
    today = datetime.now().strftime('%Y-%m-%d')
    
    stats['total_images_processed'] += image_count
    stats['total_detections'] += len(detections)
    
    # Count plastic-related detections
    # YOLO classes that might be plastic-related: bottle, cup, bag, etc.
    plastic_classes = ['bottle', 'cup', 'bowl', 'bag']
    plastic_count = sum(1 for d in detections if d.get('class_name', '').lower() in plastic_classes)
    stats['plastic_count'] += plastic_count
    
    # Update daily stats
    if today not in stats['daily_stats']:
        stats['daily_stats'][today] = {
            'images_processed': 0,
            'detections': 0,
            'plastic_count': 0
        }
    stats['daily_stats'][today]['images_processed'] += image_count
    stats['daily_stats'][today]['detections'] += len(detections)
    stats['daily_stats'][today]['plastic_count'] += plastic_count
    
    # Add to recent detections (keep last 50)
    for detection in detections:
        stats['recent_detections'].append({
            'timestamp': datetime.now().isoformat(),
            'class': detection.get('class_name', 'unknown'),
            'confidence': detection.get('confidence', 0)
        })
    if len(stats['recent_detections']) > 50:
        stats['recent_detections'] = stats['recent_detections'][-50:]
    
    save_statistics(stats)
    return stats

@app.route('/')
def home():
    return jsonify({
        'message': 'AI Marine Plastic Waste Detection API',
        'version': '1.0',
        'endpoints': {
            '/upload': 'POST - Upload image for detection',
            '/detect': 'POST - Detect plastic in uploaded image',
            '/statistics': 'GET - Get detection statistics',
            '/health': 'GET - Health check'
        }
    })

@app.route('/health')
def health():
    return jsonify({'status': 'healthy', 'model_loaded': model is not None})

@app.route('/upload', methods=['POST'])
def upload_file():
    if 'file' not in request.files:
        return jsonify({'error': 'No file provided'}), 400
    
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400
    
    if file:
        # Generate unique filename
        file_ext = os.path.splitext(file.filename)[1]
        unique_filename = f"{uuid.uuid4()}{file_ext}"
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], unique_filename)
        file.save(filepath)
        
        return jsonify({
            'message': 'File uploaded successfully',
            'filename': unique_filename,
            'filepath': filepath
        })

@app.route('/detect', methods=['POST'])
def detect_plastic():
    if 'file' not in request.files:
        return jsonify({'error': 'No file provided'}), 400
    
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400
    
    try:
        # Load model if not loaded
        load_model()
        
        # Save uploaded file
        file_ext = os.path.splitext(file.filename)[1]
        unique_filename = f"{uuid.uuid4()}{file_ext}"
        input_path = os.path.join(app.config['UPLOAD_FOLDER'], unique_filename)
        file.save(input_path)
        
        # Read image
        image = cv2.imread(input_path)
        if image is None:
            return jsonify({'error': 'Invalid image file'}), 400
        
        # Run detection
        results = model(image)
        
        # Process results
        detections = []
        for result in results:
            boxes = result.boxes
            for box in boxes:
                # Get box coordinates
                x1, y1, x2, y2 = box.xyxy[0].tolist()
                confidence = float(box.conf[0])
                class_id = int(box.cls[0])
                class_name = model.names[class_id]
                
                # Filter for plastic-related items
                plastic_classes = ['bottle', 'cup', 'bowl', 'bag', 'person', 'boat']
                if class_name.lower() in plastic_classes:
                    detections.append({
                        'class_name': class_name,
                        'class_id': class_id,
                        'confidence': round(confidence, 3),
                        'bbox': {
                            'x1': round(x1, 2),
                            'y1': round(y1, 2),
                            'x2': round(x2, 2),
                            'y2': round(y2, 2)
                        }
                    })
        
        # Draw bounding boxes on image
        result_image = image.copy()
        for detection in detections:
            bbox = detection['bbox']
            cv2.rectangle(
                result_image,
                (int(bbox['x1']), int(bbox['y1'])),
                (int(bbox['x2']), int(bbox['y2'])),
                (0, 255, 0),
                2
            )
            label = f"{detection['class_name']}: {detection['confidence']}"
            cv2.putText(
                result_image,
                label,
                (int(bbox['x1']), int(bbox['y1']) - 10),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.5,
                (0, 255, 0),
                2
            )
        
        # Save result image
        result_filename = f"result_{unique_filename}"
        result_path = os.path.join(STATIC_FOLDER, result_filename)
        cv2.imwrite(result_path, result_image)
        
        # Update statistics
        stats = update_statistics(detections)
        
        return jsonify({
            'success': True,
            'detections': detections,
            'total_detections': len(detections),
            'image_path': f"/static/{result_filename}",
            'statistics': {
                'total_images_processed': stats['total_images_processed'],
                'total_detections': stats['total_detections'],
                'plastic_count': stats['plastic_count']
            }
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/statistics')
def get_statistics():
    stats = load_statistics()
    return jsonify(stats)

@app.route('/static/<filename>')
def serve_static(filename):
    return send_from_directory(STATIC_FOLDER, filename)

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
