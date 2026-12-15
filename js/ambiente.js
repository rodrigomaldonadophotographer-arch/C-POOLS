// Música ambiental opcional. El botón existente se conserva.
// Sube la canción como music/ambiente.mp3 para activar la reproducción.
const soundButton = document.querySelector('#soundToggle');
const ambientAudio = new Audio('music/ambiente.mp3');
ambientAudio.loop = true;
ambientAudio.preload = 'none';
ambientAudio.volume = 0.22;

function setSoundState(enabled, label) {
  soundButton?.setAttribute('aria-pressed', String(enabled));
  soundButton?.classList.toggle('is-on', enabled);
  const status = soundButton?.querySelector('small');
  if (status) status.textContent = label;
}

soundButton?.addEventListener('click', async () => {
  if (ambientAudio.paused) {
    try {
      await ambientAudio.play();
      setSoundState(true, 'ACTIVADO');
    } catch (error) {
      setSoundState(false, 'SUBE MP3');
      console.info('Agrega la canción en music/ambiente.mp3 para habilitar el ambiente.');
    }
  } else {
    ambientAudio.pause();
    setSoundState(false, 'APAGADO');
  }
});

ambientAudio.addEventListener('ended', () => setSoundState(false, 'APAGADO'));
ambientAudio.addEventListener('error', () => {
  if (soundButton?.getAttribute('aria-pressed') !== 'true') return;
  setSoundState(false, 'SUBE MP3');
});
