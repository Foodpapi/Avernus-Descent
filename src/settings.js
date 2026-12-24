// The ⚙ panel: how much moves, shakes and buzzes, and the frame profiler.
import { feel, setFeel } from './game/feel.js';

const EFFECTS = [['full', 'Full', 'Movement, light and shadow, weather, reflections'], ['light', 'Light', 'Movement only — kinder to old phones'], ['off', 'Off', 'Everything stands still']];
const SWITCHES = [['follow', 'Camera follows the action when zoomed in'], ['shake', 'Screen shake'], ['rumble', 'Vibration (phone or gamepad)'], ['stats', 'Show frame times']];

function make(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

export function openSettings() {
  document.querySelectorAll('.settings-overlay').forEach(o => o.remove());
  const overlay = make('div', 'overlay settings-overlay');
  const panel = make('div', 'overlay-panel settings-panel');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Effects settings');
  overlay.appendChild(panel);
  const close = () => { overlay.remove(); window.removeEventListener('keydown', onKey, true); };
  const onKey = (e) => {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    close();
  };
  const paint = () => {
    panel.textContent = '';
    panel.appendChild(make('h3', 'accent', 'Effects'));
    const row = make('div', 'row-center');
    for (const [id, label] of EFFECTS) {
      const b = make('button', 'btn' + (feel.effects === id ? ' primary' : ''), label);
      b.setAttribute('aria-pressed', String(feel.effects === id));
      b.addEventListener('click', () => { setFeel('effects', id); paint(); });
      row.appendChild(b);
    }
    panel.appendChild(row);
    panel.appendChild(make('p', 'muted center', EFFECTS.find(e => e[0] === feel.effects)[2]));
    for (const [id, label] of SWITCHES) {
      const line = make('label', 'settings-line');
      const box = make('input');
      box.type = 'checkbox';
      box.checked = feel[id];
      box.addEventListener('change', () => setFeel(id, box.checked));
      line.append(box, label);
      panel.appendChild(line);
    }
    const done = make('button', 'btn', 'Done');
    done.addEventListener('click', close);
    const foot = make('div', 'row-center');
    foot.appendChild(done);
    panel.appendChild(foot);
  };
  paint();
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
  window.addEventListener('keydown', onKey, true);
  document.body.appendChild(overlay);
}

export function buildSettingsButton() {
  if (document.getElementById('settings-toggle')) return;
  const b = make('button', '', '⚙');
  b.id = 'settings-toggle';
  b.title = 'Effects settings';
  b.setAttribute('aria-label', 'Effects settings');
  b.addEventListener('click', openSettings);
  document.body.appendChild(b);
}
