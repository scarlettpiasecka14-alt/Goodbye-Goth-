import { playSfx, setLoopSfx } from './audio.js?v=10810';

export class StoryController {
  constructor(root, onComplete){
    this.root = root;
    this.onComplete = onComplete;
    this.step = 0;
    this.typingTimer = null;
    this.isTyping = false;
    this.typeSpeed = 66;
    this.steps = [
      {
        type:'text',
        text:'3:52 AM. The world is quiet. Scarlett and Olly have finally gone to bed.\nSix hours after they said they would, but never you mind.',
        slow:true
      },
      {
        type:'image',
        image:'assets/story/intro-cartoon-goodnight.webp',
        alt:'Scarlett and Olly saying goodnight together in bed.'
      },
      {
        type:'text',
        text:'Olly is having a rather excellent dream.\nThe Weeknd is on stage. The crowd is going wild. He has front-row seats.\nThen he hears... something.\nRustle. Rustle.',
        slow:true,
        small:'Rustle. Rustle.'
      },
      {
        type:'image',
        image:'assets/story/intro-cartoon-huh.webp',
        alt:'Olly waking up confused in bed.'
      },
      {
        type:'text',
        text:'Olly opens his eyes.\nSomething isn\'t right.\nHe turns towards Scarlett\'s side of the bed.\nShe\'s GONE.'
      },
      {
        type:'image',
        image:'assets/story/intro-cartoon-awake.webp',
        alt:'Olly looking around for Scarlett after waking up.'
      },
      {
        type:'text-note',
        text:'And in her place lies a simple, yet suspicious, note...'
      },
      {
        type:'image',
        image:'assets/story/intro-cartoon-note.webp',
        alt:'A pink ransom note from the Goths telling Olly to rescue Scarlett.'
      }
    ];
  }

  unbindKeys(){
    if(this.keyHandler){ window.removeEventListener('keydown', this.keyHandler, true); this.keyHandler = null; }
  }

  cleanupTyping(){
    if(this.typingTimer){
      clearInterval(this.typingTimer);
      this.typingTimer = null;
    }
    this.isTyping = false;
    setLoopSfx('typing', false);
  }

  render(){
    this.cleanupTyping();
    this.unbindKeys();
    const s = this.steps[this.step];

    if(s.type === 'image'){
      this.renderImage(s);
      return;
    }

    const isNoteLead = s.type === 'text-note';
    this.root.innerHTML = `
      <section class="story-screen typing-story-screen" aria-label="Goodbye Goth story narration">
        <div class="typing-story-panel ${isNoteLead ? 'note-lead-panel' : ''}">
          <div class="typing-story-text" id="typing-story-text" aria-live="polite"></div>
          <div class="typing-story-cursor" id="typing-story-cursor" aria-hidden="true"></div>
          <button id="typing-story-next" class="typing-story-next ${isNoteLead ? 'note-icon-button' : ''}" type="button" aria-label="Continue story">
            ${isNoteLead ? '<span class="note-icon" aria-hidden="true">💌</span><span class="note-icon-label">Click the note</span>' : 'Click to continue →'}
          </button>
        </div>
      </section>`;

    const textEl = document.getElementById('typing-story-text');
    const nextBtn = document.getElementById('typing-story-next');
    if(this.step === 0){
      const skip = document.createElement('button');
      skip.id = 'story-skip-intro';
      skip.className = 'story-skip-intro';
      skip.type = 'button';
      skip.textContent = 'SKIP INTRO →';
      this.root.querySelector('.story-screen').appendChild(skip);
      skip.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.cleanupTyping();
        this.unbindKeys();
        this.onComplete();
      }, { once:true });
    }
    let index = 0;
    this.isTyping = true;
    nextBtn.disabled = true;
    nextBtn.setAttribute('aria-disabled','true');

    // V9.80: an optional "small" tail (e.g. Rustle. Rustle.) is shown in a smaller size
    const smallAt = s.small ? s.text.lastIndexOf(s.small) : -1;
    const paint = (n) => {
      if(smallAt < 0){ textEl.textContent = s.text.slice(0,n); return; }
      textEl.textContent = s.text.slice(0, Math.min(n, smallAt));
      if(n > smallAt){
        const sm = document.createElement('span');
        sm.className = 'typing-story-small';
        sm.textContent = s.text.slice(smallAt, n);
        textEl.appendChild(sm);
      }
    };
    const finishTyping = () => {
      this.cleanupTyping();
      paint(s.text.length);
      nextBtn.disabled = false;
      nextBtn.removeAttribute('aria-disabled');
      nextBtn.focus();
    };

    setLoopSfx('typing', true, .7);   // typing sound plays while the line is being written
    const speed = s.slow ? 70 : (s.text.length > 110 ? 70 : Math.max(58, this.typeSpeed));   // V9.80: first two slides only a touch slower than the rest
    this.typingTimer = setInterval(() => {
      index += 1;
      paint(index);
      if(index >= s.text.length) finishTyping();
    }, speed);

    const advance = () => {
      if(this.isTyping){
        finishTyping();
        return;
      }
      this.step += 1;
      if(this.step >= this.steps.length){ this.unbindKeys(); this.onComplete(); }
      else this.render();
    };

    nextBtn.addEventListener('click', advance);
    // V9.80: Space / Enter (and the controller's A) skip the typing while it is running, and move on once it has finished.
    this.keyHandler = (e) => {
      if(e.repeat || (e.key !== ' ' && e.key !== 'Enter')) return;
      if(e.target && e.target.closest && e.target.closest('button, a, input, select, textarea')) return;   // a focused button does its own thing
      if(document.querySelector('.gg-settings.open')) return;
      e.preventDefault();
      advance();
    };
    window.addEventListener('keydown', this.keyHandler, true);
    this.root.querySelector('.typing-story-panel').addEventListener('click', (e) => {
      if(e.target.closest('#typing-story-next')) return;
      if(!this.isTyping) advance();
    });
  }

  renderImage(s){
    this.root.innerHTML = `
      <section class="story-screen cartoon-story-screen" aria-label="Goodbye Goth story">
        <div class="cartoon-story-frame">
          <button id="story-panel-next" class="cartoon-story-panel" type="button" aria-label="Continue story">
            <img class="cartoon-story-image" src="${s.image}" alt="${s.alt}">
            ${/note/.test(s.image) ? '<span class="art-hit art-hit-begin" aria-hidden="true"></span>' : ''}
          </button>
        </div>
      </section>`;

    document.getElementById('story-panel-next').addEventListener('click', () => {
      this.step += 1;
      if(this.step >= this.steps.length) this.onComplete();
      else this.render();
    });
  }

  imageProgress(){
    const imageNumber = this.steps.slice(0,this.step + 1).filter(s => s.type === 'image').length;
    return Math.max(1, Math.min(4, imageNumber));
  }
}
