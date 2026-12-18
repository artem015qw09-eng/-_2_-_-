import * as THREE from 'three';

export function createAsphaltTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#222730';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 14000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 22 + Math.floor(Math.random() * 46);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle tire wear tracks in lanes
  const gradL = ctx.createLinearGradient(88, 0, 198, 0);
  gradL.addColorStop(0, 'rgba(6,8,12,0)');
  gradL.addColorStop(0.5, 'rgba(6,8,12,0.42)');
  gradL.addColorStop(1, 'rgba(6,8,12,0)');
  ctx.fillStyle = gradL;
  ctx.fillRect(88, 0, 110, 512);

  const gradR = ctx.createLinearGradient(314, 0, 424, 0);
  gradR.addColorStop(0, 'rgba(6,8,12,0)');
  gradR.addColorStop(0.5, 'rgba(6,8,12,0.42)');
  gradR.addColorStop(1, 'rgba(6,8,12,0)');
  ctx.fillStyle = gradR;
  ctx.fillRect(314, 0, 110, 512);

  // Outer crisp solid edge lines + center dashed line (anti-glare matte paint luminance)
  ctx.fillStyle = '#7b8899';
  ctx.fillRect(16, 0, 9, 512);
  ctx.fillRect(487, 0, 9, 512);

  ctx.fillStyle = '#b88914';
  for (let y = 16; y < 512; y += 96) {
    ctx.fillRect(251, y, 10, 54);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createAsphaltBumpTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8500; i++) {
    const v = 82 + Math.floor(Math.random() * 94);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createDirtRoadTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#634d36';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const shade = 68 + Math.floor(Math.random() * 62);
    ctx.fillStyle = `rgb(${shade},${Math.floor(shade * 0.78)},${Math.floor(shade * 0.54)})`;
    ctx.fillRect(x, y, 3, 3);
  }

  ctx.fillStyle = 'rgba(50, 34, 18, 0.42)';
  ctx.fillRect(118, 0, 72, 512);
  ctx.fillRect(322, 0, 72, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createGrilleTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#070a10';
  ctx.fillRect(0, 0, 256, 256);

  // Fine honeycomb mesh
  ctx.fillStyle = '#1e293b';
  for (let y = 8; y < 248; y += 10) {
    for (let x = 8; x < 248; x += 10) {
      ctx.fillRect(x, y, 5, 5);
    }
  }

  // Polished horizontal chrome louvers
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#94a3b8');
  grad.addColorStop(0.5, '#f8fafc');
  grad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = grad;
  for (let y = 18; y < 246; y += 22) {
    ctx.fillRect(12, y, 232, 7);
  }
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 246);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createVerticalChromeGrilleTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#090d14';
  ctx.fillRect(0, 0, 256, 256);

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#cbd5e1');
  grad.addColorStop(0.5, '#ffffff');
  grad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = grad;
  for (let x = 16; x < 240; x += 14) {
    ctx.fillRect(x, 12, 5, 232);
  }
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 242, 242);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createTireTreadTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#171b22';
  ctx.fillRect(0, 0, 128, 256);

  ctx.fillStyle = '#080a0d';
  for (let y = 0; y < 256; y += 22) {
    ctx.fillRect(8, y, 42, 10);
    ctx.fillRect(78, y + 11, 42, 10);
  }
  ctx.fillRect(58, 0, 12, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createContainerBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  for (let x = 0; x < 256; x += 16) {
    const g = ctx.createLinearGradient(x, 0, x + 16, 0);
    g.addColorStop(0, '#505050');
    g.addColorStop(0.5, '#efefef');
    g.addColorStop(1, '#505050');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 16, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  return tex;
}

export function createLicensePlateTexture(plate = 'АА 7742 КВ'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 80;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#cfd8e3';
  ctx.fillRect(0, 0, 320, 80);
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 0, 34, 44);
  ctx.fillStyle = '#d9a314';
  ctx.fillRect(0, 44, 34, 36);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('UA', 17, 62);

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 5;
  ctx.strokeRect(2.5, 2.5, 315, 75);

  ctx.fillStyle = '#0b1220';
  ctx.font = 'bold 38px monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(plate, 178, 42, 260);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createBusWindowsTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 128);
  for (let x = 14; x < 490; x += 68) {
    const g = ctx.createLinearGradient(x, 12, x, 114);
    g.addColorStop(0, '#38bdf8');
    g.addColorStop(0.45, '#0c233a');
    g.addColorStop(1, '#08121e');
    ctx.fillStyle = g;
    ctx.fillRect(x, 12, 56, 104);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createDashboardTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0e131b';
  ctx.fillRect(0, 0, 512, 256);

  const drawDial = (
    cx: number,
    cy: number,
    r: number,
    title: string,
    maxLabel: number,
    step: number,
    redFrom: number
  ) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#05080d';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#334155';
    ctx.stroke();

    const startA = Math.PI * 0.75;
    const endA = Math.PI * 2.25;
    const count = maxLabel / step;
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const a = startA + t * (endA - startA);
      const isRed = i * step >= redFrom;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 16), cy + Math.sin(a) * (r - 16));
      ctx.lineTo(cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5));
      ctx.lineWidth = 3;
      ctx.strokeStyle = isRed ? '#ef4444' : '#f8fafc';
      ctx.stroke();

      ctx.fillStyle = isRed ? '#fca5a5' : '#cbd5e1';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        String(i * step),
        cx + Math.cos(a) * (r - 30),
        cy + Math.sin(a) * (r - 30)
      );
    }

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, cx, cy + 38);
    ctx.restore();
  };

  drawDial(145, 132, 92, 'КМ/Ч', 180, 20, 140);
  drawDial(367, 132, 92, 'ОБ/МИН x100', 30, 5, 25);

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(240, 62, 32, 130);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(248, 76, 16, 8);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(248, 96, 16, 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export interface CockpitGpsDisplay {
  tex: THREE.CanvasTexture;
  draw: (params: {
    speedKmh: number;
    gearLabel: string;
    fuelPct: number;
    destName: string;
    distMeters: number | null;
    weatherLabel: string;
    damagePct: number;
  }) => void;
}

export function createCockpitGpsDisplay(): CockpitGpsDisplay {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const draw: CockpitGpsDisplay['draw'] = ({
    speedKmh,
    gearLabel,
    fuelPct,
    destName,
    distMeters,
    weatherLabel,
    damagePct,
  }) => {
    ctx.fillStyle = '#07111e';
    ctx.fillRect(0, 0, 256, 160);

    // Subtle map grid lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 24; x < 256; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 160);
      ctx.stroke();
    }
    for (let y = 24; y < 160; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }

    // Header bar
    ctx.fillStyle = '#0f2136';
    ctx.fillRect(0, 0, 256, 28);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 13px sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText('GPS НАВИГАТОР', 10, 14);
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'right';
    ctx.fillText(weatherLabel, 246, 14);

    // Simulated curved route preview vector
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(205, 134);
    ctx.quadraticCurveTo(212, 85, 228, 46);
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(205, 134, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(228, 46, 5, 0, Math.PI * 2);
    ctx.fill();

    // Destination & distance
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(destName || 'Свободный путь', 10, 48, 178);

    ctx.fillStyle = distMeters !== null ? '#4ade80' : '#94a3b8';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(distMeters !== null ? `${Math.round(distMeters)} м` : '-- м', 10, 74);

    // Speed & gear readout
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 28px monospace';
    ctx.fillText(`${Math.round(speedKmh)}`, 10, 112);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(`км/ч · КПП ${gearLabel}`, 72, 114);

    // Bottom fuel & integrity bar
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(10, 138, 165, 10);
    ctx.fillStyle = fuelPct < 20 ? '#ef4444' : '#38bdf8';
    ctx.fillRect(10, 138, Math.max(4, Math.round(1.65 * fuelPct)), 10);
    ctx.fillStyle = damagePct > 55 ? '#fb7185' : '#cbd5e1';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`Т:${Math.round(fuelPct)}% ИЗН:${Math.round(damagePct)}%`, 10, 130);

    tex.needsUpdate = true;
  };

  draw({
    speedKmh: 0,
    gearLabel: 'N',
    fuelPct: 100,
    destName: 'Киев',
    distMeters: null,
    weatherLabel: 'Ясно',
    damagePct: 0,
  });

  return { tex, draw };
}

export function createSignSprite(
  title: string,
  subtitle: string,
  accentHex: string
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = 'rgba(11, 16, 24, 0.9)';
  ctx.beginPath();
  ctx.roundRect(8, 8, 496, 128, 18);
  ctx.fill();

  ctx.lineWidth = 4;
  ctx.strokeStyle = accentHex;
  ctx.stroke();

  ctx.fillStyle = accentHex;
  ctx.fillRect(22, 26, 8, 92);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText(title, 46, 24, 444);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 22px sans-serif';
  ctx.fillText(subtitle, 46, 76, 444);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(14, 4, 1);
  return sprite;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.6, 'rgba(0, 0, 0, 0.32)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}
