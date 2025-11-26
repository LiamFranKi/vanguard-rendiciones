import React, { useState, useEffect, useRef } from 'react';
import Swal from 'sweetalert2';
import './VoiceInput.css';

const VoiceInput = ({ onTextChange, value, placeholder, disabled = false }) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const recognitionRef = useRef(null);

  useEffect(() => {
    // Detectar soporte de reconocimiento de voz
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      console.warn('Reconocimiento de voz no disponible en este navegador');
      return;
    }

    // Configurar reconocimiento de voz
    const recognition = new SpeechRecognition();
    recognition.lang = 'es-PE'; // Español de Perú
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript + ' ';
        } else {
          interimTranscript += transcript;
        }
      }

      const newText = (finalTranscript || interimTranscript).trim();
      setTranscript(newText);
      
      if (finalTranscript && onTextChange) {
        // Agregar al final del valor actual (permite editar después)
        const currentValue = value || '';
        const newValue = currentValue 
          ? (currentValue + ' ' + finalTranscript).trim()
          : finalTranscript.trim();
        onTextChange(newValue);
      }
    };

    recognition.onerror = (event) => {
      console.error('Error en reconocimiento de voz:', event.error);
      setIsListening(false);
      
      if (event.error === 'no-speech') {
        Swal.fire({
          icon: 'warning',
          title: 'No se detectó voz',
          text: 'Intenta hablar nuevamente',
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 2000,
          background: '#f59e0b',
          color: '#ffffff'
        });
      } else if (event.error === 'not-allowed') {
        Swal.fire({
          icon: 'error',
          title: 'Permiso denegado',
          text: 'Por favor permite el acceso al micrófono',
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 3000,
          background: '#ef4444',
          color: '#ffffff'
        });
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      setTranscript('');
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [value, onTextChange]);

  const startListening = () => {
    if (!recognitionRef.current) {
      Swal.fire({
        icon: 'error',
        title: 'No disponible',
        text: 'El reconocimiento de voz no está disponible en tu navegador',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        background: '#ef4444',
        color: '#ffffff'
      });
      return;
    }

    try {
      recognitionRef.current.start();
    } catch (error) {
      console.error('Error iniciando reconocimiento:', error);
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  };

  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const isSupported = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!isSupported) {
    return null; // No mostrar botón si no está soportado
  }

  return (
    <div className="voice-input-container">
      <button
        type="button"
        onClick={toggleListening}
        disabled={disabled}
        className={`voice-button ${isListening ? 'listening' : ''}`}
        title={isListening ? 'Detener grabación' : 'Activar dictado por voz'}
      >
        {isListening ? (
          <>
            <span className="voice-icon">🎤</span>
            <span className="pulse-dot"></span>
            Grabando...
          </>
        ) : (
          <>
            <span className="voice-icon">🎤</span>
            Dictar
          </>
        )}
      </button>
      {isListening && (
        <div className="voice-status">
          <span className="status-dot"></span>
          Habla ahora...
        </div>
      )}
      {transcript && !isListening && (
        <div className="voice-transcript">
          Texto reconocido: {transcript}
        </div>
      )}
    </div>
  );
};

export default VoiceInput;

