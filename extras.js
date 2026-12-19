(() => {
  const button = document.querySelector('.little-rabbit');
  if (button) button.onclick = () => {
    const note = document.getElementById('bunny-note');
    note.hidden = !note.hidden;
    button.setAttribute('aria-expanded',String(!note.hidden));
  };
  const id = name => document.getElementById(name);
  const audio = id('clip');
  if (!audio) return;
  const buttonPlay = id('clip-toggle'), meter = id('clip-bar');
  const error = id('clip-error'), label = id('clip-label'), time = id('clip-time');
  const seconds = 15;
  const path = '/assets/sentiment-preview.mp3';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0, version = 0, playing = false;
  function paint(value) {
    const elapsed = Math.min(seconds, Math.max(value || 0, 0));
    meter.setAttribute('width',String(288 * elapsed / seconds));
    const remaining = '0:' + String(Math.ceil(seconds - elapsed)).padStart(2,'0');
    if (time.textContent !== remaining) time.textContent = remaining;
  }
  function update(){
    if(!playing) return;
    if(audio.currentTime>=seconds){stop();return;}
    paint(audio.currentTime);
    if(!reduce.matches) frame=requestAnimationFrame(update);
  }
  function stop(){
    ++version;
    playing=false;
    if(frame) cancelAnimationFrame(frame);
    frame=0;
    audio.pause();
    if(audio.readyState)audio.currentTime=0;
    paint(0);
    label.textContent='play preview';
    buttonPlay.setAttribute('aria-label','Play the 15 second preview');
    buttonPlay.setAttribute('aria-pressed','false');
  }
  function failed(){
    if(!playing)return;
    stop();
    error.textContent='couldn’t play the clip. tap to try again.';
  }
  buttonPlay.onclick=async()=>{
    if(playing){stop();return;}
    const run=++version;
    playing=true;
    error.textContent='';
    buttonPlay.setAttribute('aria-pressed','true');
    buttonPlay.setAttribute('aria-label','Stop the preview');
    label.textContent='stop preview';
    try {
      if(!audio.src || audio.error) audio.src=path;
      await audio.play();
      if(version===run) update();
    } catch { if(version===run) failed(); }
  };
  audio.onerror=failed;
  audio.onended=stop;
  audio.onpause=()=>{if(playing && audio.paused)stop();};
  audio.ontimeupdate=()=>{if(playing && reduce.matches)paint(audio.currentTime);};
  document.querySelectorAll('.shelf button').forEach(b=>b.addEventListener('click',()=>{
    if(id('sentiment').hidden && playing)stop();
  }));
  id('listen-clip').hidden=false;
  window.disposeClip=()=>{if(playing)stop();window.disposeClip=null;};
  window.onpagehide=()=>{if(playing)stop();};
})();
