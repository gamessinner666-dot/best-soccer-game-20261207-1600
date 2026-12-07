// Dual Keyboard + Mouse input controller with seamless aiming & responsive triggers.

export function createInputController(canvas, handlers) {
  const keys = new Set();
  const mouse = { x: 640, y: 460, active: false, leftDown: false, rightDown: false };

  function toCanvasCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / (rect.width || 1)) * canvas.width,
      y: ((clientY - rect.top) / (rect.height || 1)) * canvas.height,
    };
  }

  function onKeyDown(e) {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyJ', 'KeyZ', 'KeyQ', 'KeyK', 'KeyX', 'Space', 'KeyL'].includes(code)) {
      mouse.active = false;
    }
    if (e.repeat) return;
    keys.add(code);

    if (code === 'KeyJ' || code === 'KeyZ') handlers.onPassOrSwitch();
    else if (code === 'KeyQ' || code === 'KeyK' || code === 'KeyX') handlers.onLobOrJockey(true);
    else if (code === 'Space' || code === 'KeyL') handlers.onShotStart();
    else if (code === 'Digit1') handlers.onFormation('build');
    else if (code === 'Digit2') handlers.onFormation('press');
    else if (code === 'Digit3') handlers.onFormation('counter');
    else if (code === 'KeyP' || code === 'Escape') handlers.onPause();
    else if (code === 'KeyM') handlers.onMute();
    else if (code === 'KeyR') handlers.onRestart();
    else if (code === 'Enter') handlers.onPrimaryConfirm();
  }

  function onKeyUp(e) {
    const code = e.code;
    keys.delete(code);
    if (code === 'Space' || code === 'KeyL') handlers.onShotRelease();
    else if (code === 'KeyQ' || code === 'KeyK' || code === 'KeyX') handlers.onLobOrJockey(false);
  }

  function onMouseMove(e) {
    const pt = toCanvasCoords(e.clientX, e.clientY);
    if (Math.hypot(pt.x - mouse.x, pt.y - mouse.y) > 4) {
      mouse.active = true;
    }
    mouse.x = pt.x;
    mouse.y = pt.y;
  }

  function onMouseDown(e) {
    const pt = toCanvasCoords(e.clientX, e.clientY);
    mouse.x = pt.x;
    mouse.y = pt.y;

    if (handlers.onCanvasClick && handlers.onCanvasClick(pt.x, pt.y)) {
      return;
    }
    mouse.active = true;
    if (e.button === 0) {
      mouse.leftDown = true;
      handlers.onPassOrSwitch();
    } else if (e.button === 2) {
      mouse.rightDown = true;
      handlers.onShotStart();
    }
  }

  function onMouseUp(e) {
    if (e.button === 0) mouse.leftDown = false;
    else if (e.button === 2) {
      mouse.rightDown = false;
      handlers.onShotRelease();
    }
  }

  function onContextMenu(e) {
    e.preventDefault();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  canvas.addEventListener('contextmenu', onContextMenu);

  function getMoveVector() {
    let x = 0;
    let y = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
    const len = Math.hypot(x, y);
    if (len > 0) return { x: x / len, y: y / len, moving: true };
    return { x: 0, y: 0, moving: false };
  }

  function getAimVector(player) {
    const mv = getMoveVector();
    if (mouse.active) {
      const dx = mouse.x - player.x;
      const dy = mouse.y - player.y;
      const d = Math.hypot(dx, dy);
      if (d > 14) return { x: dx / d, y: dy / d };
    }
    if (mv.moving) return { x: mv.x, y: mv.y };
    return { x: Math.cos(player.facing), y: Math.sin(player.facing) };
  }

  return {
    getMoveVector,
    getAimVector,
    isSprinting: () => keys.has('ShiftLeft') || keys.has('ShiftRight'),
    isSecondManPress: () => keys.has('KeyE'),
    isJockeying: () => keys.has('KeyQ') || keys.has('KeyK') || keys.has('KeyX'),
    mouse,
  };
}
