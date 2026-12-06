import { performance } from 'node:perf_hooks';
import { renderPlayback } from './scene.mjs';
import { createAudio } from './audio.mjs';

const ESC = '\x1b';
const ENTER = ESC + '[?1049h' + ESC + '[?25l' + ESC + '[?7l' + ESC + '[48;2;5;4;9m' + ESC + '[2J';
const LEAVE = ESC + '[0m' + ESC + '[?7h' + ESC + '[?25h' + ESC + '[?1049l';
const FRAME_MS = 1000 / (process.argv.includes('--eco') ? 20 : 30);

function play(input, output) {
  const raw = input.isRaw;
  const audio = process.argv.includes('--sound') && !process.argv.includes('--mute') ? createAudio() : null;
  let started = performance.now();
  let pausedAt;
  let deadline = started;
  let timer;
  let waiting = false;
  function drained() {
    waiting = false;
    draw();
  }
  let stopped = false;
  let prefix = ENTER;

  function restore() {
    if (stopped) return;
    stopped = true;
    clearTimeout(timer);
    output.off('drain', drained);
    output.off('resize', redraw);
    input.off('data', key);
    input.off('end', restore);
    input.setRawMode(Boolean(raw));
    input.pause();
    output.write(LEAVE);
    if (audio?.close()) process.stderr.write('EYE: audio unavailable; ran silently.\n');
  }

  function draw(firstFrameTime) {
    if (stopped || waiting) return;
    clearTimeout(timer);
    const now = firstFrameTime ?? performance.now();
    const elapsed = ((pausedAt ?? now) - started) / 1000;
    if (pausedAt === undefined) audio?.advance(elapsed);
    const frame = renderPlayback(elapsed, output.columns || 80, output.rows || 24);
    const buffer = prefix + frame.ansi();
    prefix = '';
    waiting = !output.write(buffer);
    deadline += FRAME_MS;
    if (deadline < now) deadline = now + FRAME_MS;
    if (waiting) {
      output.once('drain', drained);
    } else if (pausedAt === undefined) {
      timer = setTimeout(draw, Math.max(0, deadline - performance.now()));
    }
  }

  function redraw() {
    deadline = performance.now();
    draw();
  }

  function key(data) {
    for (const byte of data) {
      if (byte === 3 || byte === 27) {
        restore();
        break;
      }
      const now = performance.now();
      if (byte === 32) {
        if (pausedAt === undefined) {
          pausedAt = now;
          audio?.pause();
        } else {
          started += now - pausedAt;
          pausedAt = undefined;
        }
        redraw();
      }
      if (byte === 82 || byte === 114) {
        started = now;
        audio?.restart();
        if (pausedAt !== undefined) pausedAt = now;
        redraw();
      }
    }
  }

  input.setRawMode(true);
  input.on('data', key);
  input.on('end', restore);
  output.on('resize', redraw);
  process.once('exit', restore);
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(signal, restore);
  started = performance.now();
  deadline = started;
  draw(started);
}

if (process.argv.includes('--help')) {
  process.stdout.write('EYE | node run.mjs [--eco] [--sound] [--mute]\nSTART.cmd enables sound by default. node run.mjs --sound enables sound manually.\nSpace pause, R restart, Esc / Ctrl+C exit.\nWindows Terminal: Ctrl+- makes the glyph grid denser.\n');
} else if (process.argv[2] === '--frame') {
  const [seconds, columns = '100', rows = '30'] = process.argv.slice(3);
  const dimensions = [Number(columns), Number(rows)];
  if (!Number.isFinite(Number(seconds)) || dimensions.some(n => !Number.isInteger(n) || n < 1 || n > 500)) {
    process.stderr.write('Usage: node run.mjs --frame SECONDS [COLUMNS ROWS]\n');
    process.exitCode = 1;
  } else {
    process.stdout.write(renderPlayback(Number(seconds), ...dimensions).ansi() + ESC + '[0m');
  }
} else if (process.stdin.isTTY && process.stdout.isTTY) {
  play(process.stdin, process.stdout);
} else {
  process.stderr.write('Run EYE in Windows Terminal or an ANSI-compatible terminal.\n');
  process.exitCode = 1;
}
