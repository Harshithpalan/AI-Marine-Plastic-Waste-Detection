import { useState, useEffect, useRef } from 'react'
import axios from 'axios'
import './App.css'

const API_URL = 'http://localhost:5000'

function App() {
  const [activeTab, setActiveTab] = useState('upload')
  const [selectedFile, setSelectedFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [detections, setDetections] = useState(null)
  const [resultImage, setResultImage] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [statistics, setStatistics] = useState(null)
  const [videoStream, setVideoStream] = useState(null)
  const [realTimeDetections, setRealTimeDetections] = useState([])
  const videoRef = useRef(null)
  const canvasRef = useRef(null)

  useEffect(() => {
    fetchStatistics()
    const interval = setInterval(fetchStatistics, 30000) // Update stats every 30s
    return () => clearInterval(interval)
  }, [])

  const fetchStatistics = async () => {
    try {
      const response = await axios.get(`${API_URL}/statistics`)
      setStatistics(response.data)
    } catch (err) {
      console.error('Error fetching statistics:', err)
    }
  }

  const handleFileSelect = (event) => {
    const file = event.target.files[0]
    if (file) {
      setSelectedFile(file)
      setPreviewUrl(URL.createObjectURL(file))
      setDetections(null)
      setResultImage(null)
      setError(null)
    }
  }

  const handleUpload = async () => {
    if (!selectedFile) return

    setLoading(true)
    setError(null)

    const formData = new FormData()
    formData.append('file', selectedFile)

    try {
      const response = await axios.post(`${API_URL}/detect`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })

      setDetections(response.data.detections)
      setResultImage(`${API_URL}${response.data.image_path}`)
      fetchStatistics()
    } catch (err) {
      setError(err.response?.data?.error || 'Error processing image')
    } finally {
      setLoading(false)
    }
  }

  const startWebcam = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true })
      setVideoStream(stream)
      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }
    } catch (err) {
      setError('Could not access webcam. Please check permissions.')
    }
  }

  const stopWebcam = () => {
    if (videoStream) {
      videoStream.getTracks().forEach(track => track.stop())
      setVideoStream(null)
    }
  }

  const captureFrame = async () => {
    if (!videoRef.current) return

    const canvas = document.createElement('canvas')
    canvas.width = videoRef.current.videoWidth
    canvas.height = videoRef.current.videoHeight
    const ctx = canvas.getContext('2d')
    ctx.drawImage(videoRef.current, 0, 0)

    canvas.toBlob(async (blob) => {
      const formData = new FormData()
      formData.append('file', blob, 'capture.jpg')

      setLoading(true)
      try {
        const response = await axios.post(`${API_URL}/detect`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        })
        setDetections(response.data.detections)
        setResultImage(`${API_URL}${response.data.image_path}`)
        setRealTimeDetections(response.data.detections)
        fetchStatistics()
      } catch (err) {
        setError(err.response?.data?.error || 'Error processing frame')
      } finally {
        setLoading(false)
      }
    }, 'image/jpeg')
  }

  return (
    <div className="app">
      <header className="header">
        <h1>AI Marine Plastic Waste Detection</h1>
        <p>Detect plastic waste in marine environments using AI</p>
      </header>

      <nav className="nav">
        <button
          className={activeTab === 'upload' ? 'active' : ''}
          onClick={() => setActiveTab('upload')}
        >
          Image Upload
        </button>
        <button
          className={activeTab === 'realtime' ? 'active' : ''}
          onClick={() => setActiveTab('realtime')}
        >
          Real-time Detection
        </button>
        <button
          className={activeTab === 'dashboard' ? 'active' : ''}
          onClick={() => setActiveTab('dashboard')}
        >
          Statistics Dashboard
        </button>
      </nav>

      <main className="main">
        {error && <div className="error">{error}</div>}

        {activeTab === 'upload' && (
          <div className="upload-section">
            <div className="upload-container">
              <div className="upload-area">
                <input
                  type="file"
                  id="file-input"
                  accept="image/*"
                  onChange={handleFileSelect}
                  style={{ display: 'none' }}
                />
                <label htmlFor="file-input" className="upload-label">
                  <div className="upload-icon">📁</div>
                  <p>Click to upload an image</p>
                  <p className="upload-hint">or drag and drop</p>
                </label>
              </div>

              {previewUrl && (
                <div className="preview-container">
                  <h3>Preview</h3>
                  <img src={previewUrl} alt="Preview" className="preview-image" />
                  <button
                    onClick={handleUpload}
                    disabled={loading}
                    className="btn btn-primary"
                  >
                    {loading ? 'Processing...' : 'Detect Plastic'}
                  </button>
                </div>
              )}
            </div>

            {detections && (
              <div className="results-container">
                <h3>Detection Results</h3>
                <p className="results-count">Found {detections.length} objects</p>
                {resultImage && (
                  <img src={resultImage} alt="Detection result" className="result-image" />
                )}
                <div className="detections-list">
                  {detections.map((detection, index) => (
                    <div key={index} className="detection-item">
                      <span className="detection-class">{detection.class_name}</span>
                      <span className="detection-confidence">
                        {(detection.confidence * 100).toFixed(1)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'realtime' && (
          <div className="realtime-section">
            <div className="webcam-container">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="webcam-feed"
              />
              {!videoStream && (
                <div className="webcam-placeholder">
                  <p>Webcam not started</p>
                </div>
              )}
            </div>

            <div className="webcam-controls">
              {!videoStream ? (
                <button onClick={startWebcam} className="btn btn-primary">
                  Start Webcam
                </button>
              ) : (
                <>
                  <button onClick={captureFrame} disabled={loading} className="btn btn-primary">
                    {loading ? 'Processing...' : 'Capture & Detect'}
                  </button>
                  <button onClick={stopWebcam} className="btn btn-secondary">
                    Stop Webcam
                  </button>
                </>
              )}
            </div>

            {realTimeDetections.length > 0 && (
              <div className="realtime-results">
                <h3>Real-time Detections</h3>
                <div className="detections-list">
                  {realTimeDetections.map((detection, index) => (
                    <div key={index} className="detection-item">
                      <span className="detection-class">{detection.class_name}</span>
                      <span className="detection-confidence">
                        {(detection.confidence * 100).toFixed(1)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'dashboard' && (
          <div className="dashboard-section">
            {statistics ? (
              <>
                <div className="stats-cards">
                  <div className="stat-card">
                    <h3>Total Images Processed</h3>
                    <p className="stat-value">{statistics.total_images_processed}</p>
                  </div>
                  <div className="stat-card">
                    <h3>Total Detections</h3>
                    <p className="stat-value">{statistics.total_detections}</p>
                  </div>
                  <div className="stat-card">
                    <h3>Plastic Items Detected</h3>
                    <p className="stat-value">{statistics.plastic_count}</p>
                  </div>
                </div>

                <div className="recent-detections">
                  <h3>Recent Detections</h3>
                  {statistics.recent_detections.length > 0 ? (
                    <ul className="detections-history">
                      {statistics.recent_detections.slice(-10).reverse().map((detection, index) => (
                        <li key={index} className="history-item">
                          <span className="history-class">{detection.class}</span>
                          <span className="history-confidence">
                            {(detection.confidence * 100).toFixed(1)}%
                          </span>
                          <span className="history-time">
                            {new Date(detection.timestamp).toLocaleTimeString()}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>No detections yet</p>
                  )}
                </div>

                {Object.keys(statistics.daily_stats).length > 0 && (
                  <div className="daily-stats">
                    <h3>Daily Statistics</h3>
                    <table className="stats-table">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Images</th>
                          <th>Detections</th>
                          <th>Plastic Items</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Object.entries(statistics.daily_stats)
                          .sort((a, b) => b[0].localeCompare(a[0]))
                          .slice(0, 7)
                          .map(([date, stats]) => (
                            <tr key={date}>
                              <td>{date}</td>
                              <td>{stats.images_processed}</td>
                              <td>{stats.detections}</td>
                              <td>{stats.plastic_count}</td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            ) : (
              <p>Loading statistics...</p>
            )}
          </div>
        )}
      </main>

      <footer className="footer">
        <p>AI Marine Plastic Waste Detection - Powered by YOLOv8</p>
      </footer>
    </div>
  )
}

export default App
