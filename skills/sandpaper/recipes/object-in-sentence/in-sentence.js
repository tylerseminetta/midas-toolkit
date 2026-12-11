/* Sandpaper recipe: an object in the sentence. Load after sandpaper.js.
 *
 * A small object takes the place of a word in a headline: a wheel for "bike", a bean for "coffee",
 * a short clip, a stack of faces. Taken from 2025 award-winning sites: cheap to build, and very distinctive.
 *
 * The sentence keeps a gap open for the object. The object lives on its own layer inside the
 * headline, behind the letters by default, so on its way in it passes behind the words it crosses
 * and lands in the gap. Only transform and opacity move, as a pure function of time.
 *
 *   <h1>Bring your <span class="slot" data-word="bike"></span> in Monday.</h1>
 *   <div class="wheel"><div class="spin">…svg…</div><i class="shadow"></i></div>
 *
 *   Sandpaper.inSentence(sp, { slot: '.slot', object: '.wheel', enter: 'roll', at: 0.6 });
 *   Sandpaper.type.reveal(sp, 'h1', { kind: 'mask', at: 0.1 });      // call inSentence first
 *
 * Options
 *   slot     the gap: an empty inline element sized in em (`display:inline-block; width:.95em; height:.7em`)
 *            so it scales with the type. Its data-word is the word the object stands for: screen readers
 *            read the sentence with that word in place
 *   object   the thing that lands in the gap, sized in em too. Optional children:
 *              .spin    turns with the roll (a wheel, a coin, a bean)
 *              .sharp   inside .spin: detail that strobes when it spins fast (spokes, tread). Fades out at speed
 *              .smear   inside .spin: the same detail pre-blurred (a soft disc). Fades in at speed, so a fast
 *                       turn reads as motion blur, not a wagon wheel going backwards
 *              .shadow  stays on the line
 *   enter    'roll'  rolls along the line from off the right edge, turning exactly as far as it travels, and brakes
 *            'drop'  falls in from above the stage, picking up speed, lands and hops once
 *            'pop'   grows from nothing in place, on a spring
 *   at, dur  start and length in seconds (default 0.6, and 1.6 to roll, 1 to drop, 0.7 to pop)
 *   bounce   0 to 0.3. Roll: above 0.15 it rolls a little past the gap and back (default 0.1, no overshoot).
 *            Drop: the height of the hop (default 0.12). Pop: the spring's overshoot (default 0.12).
 *            Position and scale only, never opacity
 *   layer    'behind' (default) or 'front' of the letters
 *   sink     em to sit the object below the baseline (default 0: it stands on the line)
 *   clock    'elapsed' (default: plays once, even when the stage loops) or 't'
 *
 * Returns { angle(t) } (the spin in degrees at time t, to drive anything that should turn with it)
 * and { measure() } (call after you change the layout yourself; resizes are handled).
 */
(function (root) {
  'use strict';
  const SP = root.Sandpaper; if (!SP) throw new Error('Load sandpaper.js before in-sentence.js');
  const doc = root.document;
  const find = (x, within) => (typeof x === 'string' ? (within || doc).querySelector(x) : x);
  // position of el inside anc, from layout boxes: transforms (reveals, parallax) do not disturb it
  function offsetIn(el, anc) { let x = 0, y = 0; for (let e = el; e && e !== anc; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return [x, y]; }

  SP.inSentence = function (sp, o = {}) {
    const slot = find(o.slot, sp.el), obj = find(o.object, sp.el);
    if (!slot || !obj) throw new Error('inSentence: slot and object must both be on the page');
    const line = slot.closest('h1,h2,h3,h4,p,[data-sentence]') || slot.parentElement;
    const enter = o.enter || 'roll', at = o.at != null ? o.at : 0.6, dur = o.dur || { roll: 1.6, drop: 1, pop: 0.7 }[enter] || 1;
    const B = SP.clamp(o.bounce != null ? o.bounce : enter === 'roll' ? 0.1 : 0.12, 0, 0.3);
    const E = SP.ease;

    // The word the object stands for stays in the text, visually hidden, so the sentence reads whole
    if (slot.dataset.word && !slot.querySelector('.sp-said')) {
      const said = doc.createElement('span'); said.className = 'sp-said'; said.textContent = slot.dataset.word;
      said.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap';
      slot.style.position = 'relative'; slot.appendChild(said);
    }

    // The object joins the headline's own layer stack: z -1 is behind the letters, 1 in front
    if (getComputedStyle(line).position === 'static') line.style.position = 'relative';
    line.style.isolation = 'isolate';
    line.appendChild(obj);
    obj.style.position = 'absolute'; obj.style.left = '0'; obj.style.top = '0';
    obj.style.zIndex = o.layer === 'front' ? '1' : '-1'; obj.setAttribute('aria-hidden', 'true'); obj.setAttribute('data-sp-object', '');
    const spin = obj.querySelector('.spin'), shadow = obj.querySelector('.shadow'), sharp = obj.querySelector('.sharp'), smear = obj.querySelector('.smear');

    let m = null;
    function measure() {
      const [sx, sy] = offsetIn(slot, line), [lx, ly] = offsetIn(line, sp.el);
      const ow = obj.offsetWidth, oh = obj.offsetHeight, em = parseFloat(getComputedStyle(line).fontSize) || 16;
      const x = Math.round(sx + (slot.offsetWidth - ow) / 2), y = Math.round(sy + slot.offsetHeight - oh + (o.sink || 0) * em);
      m = { x, y, ow, oh, r: ow / 2,
        fromRight: sp.width - lx - x + ow * 0.1,          // starts just past the right edge, so it shows on its first frames
        fromTop: -(ly + y + oh * 1.1) };                   // starts just above the stage
    }
    sp.on('resize', () => { m = null; });

    // how far from its resting place the object is at time t: 1 where it starts, 0 once it has landed
    const travel = (t) => {
      const p = SP.clamp((t - at) / dur);
      if (p <= 0) return 1; if (p >= 1) return 0;
      // Roll: steady braking, so it enters no faster than it must (2 to 3 times its average speed; a spring
      // starts at 7, which strobes). With a > 1 it passes the gap by a hair and rolls back.
      if (enter === 'roll') { const a = B * 6.67; return (1 - p) * (1 - p) * (1 - a * p); }
      // Drop: it was let go above the stage, so it comes in already falling and gathers speed, meets the
      // line at c, then one small hop that dies away
      if (enter === 'drop') { const c = 0.62, v = 0.4, s = p / c; return p < c ? 1 - (v * s + (1 - v) * s * s) : B * 0.35 * Math.sin((Math.PI * (p - c)) / (1 - c)); }
      return 1 - E.spring(p, B);
    };
    const angle = (t) => (enter === 'roll' && m ? (travel(t) * m.fromRight / m.r) * (180 / Math.PI) : 0);
    // turns per second at time t, for the speed blur
    const turns = (t) => { const h = 1 / 240; return Math.abs(angle(t + h) - angle(t - h)) / (2 * h) / 360; };

    let labelled = false;
    sp.update((tt) => {
      const t = o.clock === 't' ? tt : sp.elapsed;
      if (!m) measure();
      // A reveal kit that splits the text labels the line with its text; make sure that label has the hidden
      // word in it, a space for each line break, and nothing from the object
      if (!labelled) {
        labelled = true;
        if (line.hasAttribute('aria-label')) {
          const c = line.cloneNode(true);
          c.querySelectorAll('br').forEach((b) => b.replaceWith(' ')); c.querySelectorAll('[data-sp-object]').forEach((n) => n.remove());
          line.setAttribute('aria-label', c.textContent.replace(/\s+/g, ' ').trim());
        }
      }
      const k = travel(t), p = SP.clamp((t - at) / dur);
      let dx = 0, dy = 0, s = 1, rot = 0;
      if (enter === 'roll') { dx = k * m.fromRight; rot = angle(t); }
      else if (enter === 'drop') { dy = k * m.fromTop; rot = k * -14; }
      else { s = p <= 0 ? 0 : 1 - k; }
      const rest = Math.abs(dx) + Math.abs(dy) < 0.01 && Math.abs(s - 1) < 1e-4;
      obj.style.transform = rest ? `translate(${m.x}px,${m.y}px)` : `translate(${(m.x + dx).toFixed(2)}px,${(m.y + dy).toFixed(2)}px)${s !== 1 ? ` scale(${Math.max(0, s).toFixed(4)})` : ''}`;
      obj.style.opacity = enter === 'pop' && p < 0.25 ? SP.clamp(p * 4).toFixed(3) : '';   // a pop fades in fast; springs never touch opacity
      if (spin) spin.style.transform = Math.abs(rot) < 0.001 ? '' : `rotate(${rot.toFixed(3)}deg)`;
      if (sharp && smear) {                                // past about 1.2 turns a second, detail strobes: show its blur instead
        const b = SP.smoothstep(1.2, 3, turns(t));
        smear.style.opacity = b < 0.001 ? '0' : b.toFixed(3);
        sharp.style.opacity = b < 0.001 ? '' : (1 - b).toFixed(3);
      }
      if (shadow && enter === 'drop') {                    // the shadow stays on the line and gathers as the object comes down
        const h = SP.clamp(dy / m.fromTop);
        shadow.style.transform = h < 0.001 ? '' : `translateY(${(-dy).toFixed(2)}px) scale(${(1 - h * 0.6).toFixed(4)})`;
        shadow.style.opacity = h < 0.001 ? '' : (1 - h).toFixed(3);
      }
    });

    return { measure: () => { measure(); sp.invalidate(); }, angle: (t) => angle(t) };
  };
})(typeof window !== 'undefined' ? window : globalThis);
