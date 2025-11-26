import React, { useRef, useState, useCallback } from 'react';
import Swal from 'sweetalert2';
import './ImageCapture.css';

const ImageCapture = ({ onImageCapture, tipoDocumento }) => {
  const [capturedImage, setCapturedImage] = useState(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [stream, setStream] = useState(null);
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputMobileRef = useRef(null);

  // Abrir selector de archivos
  const handleFileSelect = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  // Manejar selección de archivo (PC o móvil)
  const handleFileChange = useCallback((e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: 'Por favor selecciona una imagen válida',
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 3000,
          background: '#ef4444',
          color: '#ffffff'
        });
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const imageDataUrl = event.target.result;
        setCapturedImage(imageDataUrl);
        onImageCapture?.(imageDataUrl, file);
      };
      reader.readAsDataURL(file);
    }

    // Limpiar input para permitir seleccionar el mismo archivo de nuevo
    e.target.value = '';
  }, [onImageCapture]);

  // Iniciar captura desde cámara
  const startCameraCapture = useCallback(async () => {
    try {
      setIsCapturing(true);
      
      // Intentar usar la cámara trasera en móviles, frontal como fallback
      const constraints = {
        video: {
          facingMode: { ideal: 'environment' }, // Cámara trasera en móviles
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        }
      };

      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(mediaStream);
      
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.play();
      }
    } catch (error) {
      console.error('Error accediendo a la cámara:', error);
      setIsCapturing(false);
      
      let errorMessage = 'No se pudo acceder a la cámara. ';
      if (error.name === 'NotAllowedError') {
        errorMessage += 'Por favor, permite el acceso a la cámara en la configuración del navegador.';
      } else if (error.name === 'NotFoundError') {
        errorMessage += 'No se encontró ninguna cámara en el dispositivo.';
      } else {
        errorMessage += 'Puedes seleccionar una imagen desde tu dispositivo.';
      }

      Swal.fire({
        icon: 'error',
        title: 'Error de cámara',
        text: errorMessage,
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 4000,
        background: '#ef4444',
        color: '#ffffff'
      });

      // Si falla la cámara, ofrecer seleccionar archivo
      setTimeout(() => {
        handleFileSelect();
      }, 1000);
    }
  }, [handleFileSelect]);

  // Detener captura de cámara
  const stopCameraCapture = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCapturing(false);
  }, [stream]);

  // Capturar foto desde video
  const capturePhoto = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    // Ajustar tamaño del canvas al video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Dibujar frame del video en el canvas
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Convertir canvas a blob y luego a data URL
    canvas.toBlob((blob) => {
      if (blob) {
        const reader = new FileReader();
        reader.onload = (event) => {
          const imageDataUrl = event.target.result;
          setCapturedImage(imageDataUrl);
          onImageCapture?.(imageDataUrl, blob);
          
          // Detener cámara después de capturar
          stopCameraCapture();
        };
        reader.readAsDataURL(blob);
      }
    }, 'image/jpeg', 0.9);
  }, [onImageCapture, stopCameraCapture]);

  // Limpiar imagen capturada
  const clearImage = useCallback(() => {
    setCapturedImage(null);
    stopCameraCapture();
    onImageCapture?.(null, null);
  }, [onImageCapture, stopCameraCapture]);

  // Limpiar al desmontar
  React.useEffect(() => {
    return () => {
      stopCameraCapture();
      setCapturedImage(null);
    };
  }, [stopCameraCapture]);

  return (
    <div className="image-capture-container">
      {!capturedImage && !isCapturing && (
        <div className="image-capture-options">
          <h3>Capturar o seleccionar imagen del documento</h3>
          <div className="capture-buttons">
            {/* Botón para cámara - solo mostrar si hay soporte */}
            {navigator.mediaDevices && navigator.mediaDevices.getUserMedia && (
              <button
                onClick={startCameraCapture}
                className="btn-capture btn-camera"
                type="button"
              >
                <span className="icon">📷</span>
                Escanear con cámara
              </button>
            )}
            
            {/* Botón para seleccionar archivo */}
            <button
              onClick={handleFileSelect}
              className="btn-capture btn-file"
              type="button"
            >
              <span className="icon">📁</span>
              Seleccionar imagen
            </button>
          </div>

          {/* Input de archivo oculto para PC */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />

          {/* Input de archivo para móvil con captura */}
          <input
            ref={fileInputMobileRef}
            type="file"
            accept="image/*"
            capture="environment" // Cámara trasera en móviles
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />
        </div>
      )}

      {isCapturing && !capturedImage && (
        <div className="camera-preview">
          <div className="camera-header">
            <h3>Captura desde cámara</h3>
            <button onClick={stopCameraCapture} className="btn-close-camera">
              ✕
            </button>
          </div>
          <div className="video-wrapper">
            <video ref={videoRef} autoPlay playsInline className="camera-video"></video>
            <canvas ref={canvasRef} style={{ display: 'none' }}></canvas>
          </div>
          <div className="camera-controls">
            <button onClick={capturePhoto} className="btn-capture-photo">
              <span className="camera-button-circle"></span>
            </button>
          </div>
          <p className="camera-hint">Coloca el documento dentro del marco y toca el botón para capturar</p>
        </div>
      )}

      {capturedImage && (
        <div className="captured-image-preview">
          <div className="image-header">
            <h3>Imagen capturada</h3>
            <div className="image-actions">
              <button onClick={clearImage} className="btn-clear">
                Cambiar imagen
              </button>
            </div>
          </div>
          <div className="image-wrapper">
            <img src={capturedImage} alt="Documento capturado" />
          </div>
        </div>
      )}
    </div>
  );
};

export default ImageCapture;

