# AI Marine Plastic Waste Detection

A web application that uses AI to detect plastic waste in marine environments. Built with React frontend and Flask backend, powered by YOLOv8 for object detection.

## Features

- **Image Upload**: Upload images for plastic detection analysis
- **Real-time Detection**: Webcam-based real-time plastic detection
- **Detection Results**: Display detection results with bounding boxes and confidence scores
- **Statistics Dashboard**: Track detection statistics and trends over time
- **AI-Powered**: Uses YOLOv8 pre-trained model for accurate object detection

## Tech Stack

### Backend
- **Flask**: Python web framework
- **YOLOv8**: Object detection model (via Ultralytics)
- **OpenCV**: Image processing
- **Flask-CORS**: Cross-origin resource sharing

### Frontend
- **React**: UI framework
- **Vite**: Build tool
- **Axios**: HTTP client
- **Chart.js**: Data visualization (optional for future enhancements)

## Prerequisites

- Python 3.8 or higher
- Node.js 16 or higher
- npm or yarn

## Installation

### 1. Clone the repository

```bash
cd "D:\AI Marine Plastic Waste Detection"
```

### 2. Backend Setup

Navigate to the backend directory and install dependencies:

```bash
cd backend
pip install -r requirements.txt
```

The first time you run the application, YOLOv8 will automatically download the pre-trained model (`yolov8n.pt`).

### 3. Frontend Setup

Navigate to the frontend directory and install dependencies:

```bash
cd frontend
npm install
```

## Running the Application

### Start the Backend

From the project root:

```bash
cd backend
python app.py
```

The Flask server will start on `http://localhost:5000`

### Start the Frontend

From the project root (in a new terminal):

```bash
cd frontend
npm run dev
```

The React development server will start on `http://localhost:5173` (or another port if 5173 is in use)

### Access the Application

Open your browser and navigate to `http://localhost:5173`

## Usage

### Image Upload

1. Click on the "Image Upload" tab
2. Click the upload area or drag and drop an image
3. Click "Detect Plastic" to analyze the image
4. View detection results with bounding boxes and confidence scores

### Real-time Detection

1. Click on the "Real-time Detection" tab
2. Click "Start Webcam" to activate your camera
3. Click "Capture & Detect" to analyze the current frame
4. View real-time detection results

### Statistics Dashboard

1. Click on the "Statistics Dashboard" tab
2. View:
   - Total images processed
   - Total detections
   - Plastic items detected
   - Recent detection history
   - Daily statistics

## API Endpoints

### Backend API (http://localhost:5000)

- `GET /` - API information
- `GET /health` - Health check
- `POST /upload` - Upload an image
- `POST /detect` - Detect plastic in uploaded image
- `GET /statistics` - Get detection statistics
- `GET /static/<filename>` - Serve processed images

## Project Structure

```
AI Marine Plastic Waste Detection/
├── backend/
│   ├── app.py              # Flask application
│   ├── requirements.txt    # Python dependencies
│   └── logs/               # Statistics and logs
├── frontend/
│   ├── src/
│   │   ├── App.jsx         # Main React component
│   │   ├── App.css         # Styles
│   │   └── assets/         # Static assets
│   ├── package.json       # Node dependencies
│   └── vite.config.js      # Vite configuration
├── uploads/                # Uploaded images
├── static/                 # Processed images with detections
└── README.md              # This file
```

## Customization

### Adjusting Detection Classes

The model currently detects common objects that may be plastic-related. To customize the detection classes, edit the `plastic_classes` list in `backend/app.py`:

```python
plastic_classes = ['bottle', 'cup', 'bowl', 'bag', 'person', 'boat']
```

### Using a Different YOLO Model

To use a different YOLO model (e.g., yolov8s.pt for better accuracy), change the model in `backend/app.py`:

```python
model = YOLO('yolov8s.pt')  # Small model
# or
model = YOLO('yolov8m.pt')  # Medium model
# or
model = YOLO('yolov8l.pt')  # Large model
```

Note: Larger models are more accurate but slower.

### Training on Custom Dataset

For better plastic detection accuracy, you can fine-tune the model on a marine plastic dataset:

```python
# In your Python script
from ultralytics import YOLO

model = YOLO('yolov8n.pt')
model.train(data='your_dataset.yaml', epochs=50)
```

## Troubleshooting

### Model Download Issues

If the YOLO model fails to download, you can manually download it:

```bash
# In the backend directory
pip install ultralytics
python -c "from ultralytics import YOLO; YOLO('yolov8n.pt')"
```

### CORS Errors

If you encounter CORS errors, ensure Flask-CORS is installed and properly configured in `backend/app.py`.

### Webcam Access Denied

If the webcam doesn't work, ensure:
- Your browser has camera permissions
- You're using HTTPS or localhost (browsers block camera access on HTTP except localhost)
- No other application is using the camera

### Port Already in Use

If port 5000 or 5173 is already in use, you can change the ports:

**Backend (app.py):**
```python
app.run(debug=True, host='0.0.0.0', port=5001)  # Change to 5001
```

**Frontend (vite.config.js):**
```javascript
export default defineConfig({
  server: {
    port: 5174  // Change to 5174
  }
})
```

Then update the API_URL in `frontend/src/App.jsx`:
```javascript
const API_URL = 'http://localhost:5001'
```

## Future Enhancements

- [ ] Add more advanced visualization with Chart.js
- [ ] Implement video file analysis
- [ ] Add user authentication
- [ ] Deploy to cloud (AWS, GCP, Azure)
- [ ] Add database for persistent storage
- [ ] Implement batch image processing
- [ ] Add export functionality for reports
- [ ] Fine-tune model on marine plastic dataset

## License

This project is for educational and research purposes.

## Acknowledgments

- YOLOv8 by Ultralytics
- React and Vite teams
- Flask and OpenCV communities
