/**
 * Procedural Equirectangular Interior Panorama Generator
 * Generates high-fidelity 360 architectural interior environments
 * matching modern luxury residence styling (warm oak floors, sheer curtains,
 * cream sofa, wooden dining set, potted plant, recessed cove lighting).
 */

export function generateArchitecturalPano(roomType: 'living' | 'kitchen' | 'bedroom' | 'entrance' | 'bath'): string {
  if (typeof document === 'undefined') return '';

  const width = 2048;
  const height = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (!ctx) return '';

  const isBath = roomType === 'bath';
  const isKitchen = roomType === 'kitchen';
  const isBed = roomType === 'bedroom';

  // 1. Base Wall & Ceiling Gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  if (isBath) {
    bgGrad.addColorStop(0, '#1E2022');
    bgGrad.addColorStop(0.48, '#D1CCC6');
    bgGrad.addColorStop(0.52, '#BFB8AF');
    bgGrad.addColorStop(1, '#1A1C1E');
  } else if (isKitchen) {
    bgGrad.addColorStop(0, '#262422');
    bgGrad.addColorStop(0.46, '#F5F2EB');
    bgGrad.addColorStop(0.53, '#EBE4D8');
    bgGrad.addColorStop(1, '#8B7355');
  } else if (isBed) {
    bgGrad.addColorStop(0, '#22201D');
    bgGrad.addColorStop(0.46, '#F1ECE2');
    bgGrad.addColorStop(0.53, '#E2D9CC');
    bgGrad.addColorStop(1, '#7A624C');
  } else {
    // Living room (Sample Render Reference: Warm Minimalist Modern Luxury)
    bgGrad.addColorStop(0, '#1F1D1B'); // Warm charcoal architectural ceiling
    bgGrad.addColorStop(0.24, '#2B2825');
    bgGrad.addColorStop(0.44, '#F7F4EE'); // Clean off-white architectural walls
    bgGrad.addColorStop(0.52, '#EDE6D9');
    bgGrad.addColorStop(1, '#A08264'); // Warm natural oak flooring
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Ceiling Cove Lighting & Recessed Linear Illumination
  const coveGrad = ctx.createLinearGradient(0, 0, 0, height * 0.44);
  coveGrad.addColorStop(0, 'rgba(255, 240, 215, 0.28)');
  coveGrad.addColorStop(0.65, 'rgba(255, 230, 195, 0.45)');
  coveGrad.addColorStop(0.92, 'rgba(255, 245, 225, 0.15)');
  coveGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = coveGrad;
  ctx.fillRect(0, 0, width, height * 0.44);

  // Linear recessed LED light lines on ceiling
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 250, 240, 0.95)';
  ctx.lineWidth = 3.5;
  ctx.shadowColor = '#FFE0AA';
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.moveTo(0, height * 0.22);
  ctx.lineTo(width, height * 0.22);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, height * 0.14);
  ctx.lineTo(width, height * 0.14);
  ctx.stroke();
  ctx.restore();

  // 3. Wall Baseboards and Architectural Panels
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, height * 0.518, width, height * 0.008); // White slim baseboard

  // Subtle vertical panel rhythm
  const panelCount = 16;
  const colWidth = width / panelCount;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.04)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= panelCount; i++) {
    const x = i * colWidth;
    ctx.beginPath();
    ctx.moveTo(x, height * 0.24);
    ctx.lineTo(x, height * 0.52);
    ctx.stroke();
  }

  // 4. Floor: Natural Oak Parquet / Plank with Depth & Warm Reflections
  const floorStartY = height * 0.52;
  const floorHeight = height - floorStartY;

  // Warm wood base gradient
  const woodGrad = ctx.createLinearGradient(0, floorStartY, 0, height);
  woodGrad.addColorStop(0, '#BCA182');
  woodGrad.addColorStop(0.3, '#A98C6D');
  woodGrad.addColorStop(0.7, '#8C7053');
  woodGrad.addColorStop(1, '#6F563E');
  ctx.fillStyle = woodGrad;
  ctx.fillRect(0, floorStartY, width, floorHeight);

  // Horizontal wood plank perspective lines
  const plankRows = 22;
  for (let r = 0; r < plankRows; r++) {
    const ratio = Math.pow(r / plankRows, 2.1);
    const lineY = floorStartY + ratio * floorHeight;
    ctx.strokeStyle = 'rgba(60, 40, 20, 0.22)';
    ctx.lineWidth = 1 + ratio * 1.5;
    ctx.beginPath();
    ctx.moveTo(0, lineY);
    ctx.lineTo(width, lineY);
    ctx.stroke();
  }

  // Longitudinal wood plank seams with staggered offset
  for (let c = 0; c < 36; c++) {
    const x = (c / 36) * width;
    ctx.strokeStyle = 'rgba(70, 45, 25, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, floorStartY);
    ctx.lineTo((x * 1.4) % width, height);
    ctx.stroke();
  }

  // Soft daylight reflection on the polished oak floor
  const floorSheen = ctx.createRadialGradient(
    width * 0.48, floorStartY + floorHeight * 0.35, 10,
    width * 0.48, floorStartY + floorHeight * 0.35, width * 0.35
  );
  floorSheen.addColorStop(0, 'rgba(255, 252, 245, 0.28)');
  floorSheen.addColorStop(0.5, 'rgba(255, 245, 230, 0.12)');
  floorSheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = floorSheen;
  ctx.fillRect(0, floorStartY, width, floorHeight);

  // 5. Floor-to-Ceiling Panoramic Window & Sheer White Curtains (Center-Right: x 30% ~ 58%)
  const winX = width * 0.30;
  const winW = width * 0.28;
  const winY = height * 0.22;
  const winH = height * 0.30;

  // Outdoor daylight garden / soft sky vista
  const skyGrad = ctx.createLinearGradient(0, winY, 0, winY + winH);
  skyGrad.addColorStop(0, '#E8F3FD'); // Soft sky
  skyGrad.addColorStop(0.65, '#F7FAFD'); // Bright horizon glow
  skyGrad.addColorStop(0.85, '#CCD7CB'); // Soft greenery outside
  skyGrad.addColorStop(1, '#8C9E8E');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(winX, winY, winW, winH);

  // Slim minimal black architectural window frames
  ctx.strokeStyle = '#222325';
  ctx.lineWidth = 4;
  ctx.strokeRect(winX, winY, winW, winH);
  const winCols = 4;
  for (let m = 1; m < winCols; m++) {
    ctx.beginPath();
    ctx.moveTo(winX + (winW / winCols) * m, winY);
    ctx.lineTo(winX + (winW / winCols) * m, winY + winH);
    ctx.stroke();
  }

  // Translucent Sheer White Curtains with Elegant Pleats
  const curtainGrad = ctx.createLinearGradient(winX, 0, winX + winW, 0);
  curtainGrad.addColorStop(0, 'rgba(255, 255, 255, 0.88)');
  curtainGrad.addColorStop(0.2, 'rgba(255, 255, 255, 0.55)');
  curtainGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.35)');
  curtainGrad.addColorStop(0.8, 'rgba(255, 255, 255, 0.65)');
  curtainGrad.addColorStop(1, 'rgba(255, 255, 255, 0.92)');
  ctx.fillStyle = curtainGrad;
  ctx.fillRect(winX, winY, winW, winH + 10);

  // Sheer curtain vertical fold ripples
  for (let f = 0; f < 28; f++) {
    const fx = winX + (f / 28) * winW;
    ctx.strokeStyle = f % 2 === 0 ? 'rgba(255, 255, 255, 0.45)' : 'rgba(215, 210, 205, 0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(fx, winY);
    ctx.lineTo(fx + (Math.sin(f) * 4), winY + winH + 10);
    ctx.stroke();
  }

  // 6. Indoor Tall Potted Plant Beside Window (Ficus / Tropical architectural plant)
  const plantBaseX = winX + winW - width * 0.035;
  const plantBaseY = height * 0.52;
  // Modern cylinder ceramic planter (beige off-white)
  ctx.fillStyle = '#E3DED7';
  ctx.beginPath();
  ctx.roundRect(plantBaseX - 22, plantBaseY - 50, 44, 52, [4, 4, 8, 8]);
  ctx.fill();
  ctx.strokeStyle = '#B8B0A5';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Plant soil top
  ctx.fillStyle = '#4A3B32';
  ctx.beginPath();
  ctx.ellipse(plantBaseX, plantBaseY - 50, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Green plant stems and lush architectural leaves
  ctx.strokeStyle = '#2F4F30';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(plantBaseX, plantBaseY - 50);
  ctx.quadraticCurveTo(plantBaseX - 10, plantBaseY - 95, plantBaseX - 5, plantBaseY - 140);
  ctx.moveTo(plantBaseX, plantBaseY - 50);
  ctx.quadraticCurveTo(plantBaseX + 12, plantBaseY - 90, plantBaseX + 18, plantBaseY - 130);
  ctx.stroke();

  // Leaves
  const leafColors = ['#385E38', '#4A754B', '#2C4A2D', '#558256'];
  const leafPositions = [
    { x: plantBaseX - 18, y: plantBaseY - 135, rx: 20, ry: 10, rot: -0.4 },
    { x: plantBaseX + 12, y: plantBaseY - 140, rx: 22, ry: 11, rot: 0.35 },
    { x: plantBaseX - 28, y: plantBaseY - 110, rx: 24, ry: 12, rot: -0.6 },
    { x: plantBaseX + 24, y: plantBaseY - 115, rx: 25, ry: 12, rot: 0.5 },
    { x: plantBaseX - 12, y: plantBaseY - 85, rx: 22, ry: 11, rot: -0.3 },
    { x: plantBaseX + 20, y: plantBaseY - 80, rx: 22, ry: 10, rot: 0.4 },
  ];
  leafPositions.forEach((leaf, i) => {
    ctx.fillStyle = leafColors[i % leafColors.length];
    ctx.beginPath();
    ctx.ellipse(leaf.x, leaf.y, leaf.rx, leaf.ry, leaf.rot, 0, Math.PI * 2);
    ctx.fill();
  });

  // 7. Minimalist Scandinavian Dining Table & Chairs (Left area: x 14% ~ 27%)
  const diningX = width * 0.16;
  const diningY = height * 0.49;
  const diningW = width * 0.10;
  const diningH = height * 0.05;

  // Suspended modern black pendant lights above dining table
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(diningX + diningW * 0.35, height * 0.22);
  ctx.lineTo(diningX + diningW * 0.35, diningY - 35);
  ctx.moveTo(diningX + diningW * 0.65, height * 0.22);
  ctx.lineTo(diningX + diningW * 0.65, diningY - 35);
  ctx.stroke();

  // Pendant lampshades
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(diningX + diningW * 0.35, diningY - 35, 9, 0, Math.PI, false);
  ctx.arc(diningX + diningW * 0.65, diningY - 35, 9, 0, Math.PI, false);
  ctx.fill();

  // Warm light glow under pendant
  const glow1 = ctx.createRadialGradient(
    diningX + diningW * 0.5, diningY - 20, 2,
    diningX + diningW * 0.5, diningY - 20, 45
  );
  glow1.addColorStop(0, 'rgba(255, 235, 195, 0.4)');
  glow1.addColorStop(1, 'rgba(255, 235, 195, 0)');
  ctx.fillStyle = glow1;
  ctx.fillRect(diningX, diningY - 30, diningW, 60);

  // Dining Tabletop (Natural light oak)
  ctx.fillStyle = '#C8AB8B';
  ctx.beginPath();
  ctx.roundRect(diningX, diningY, diningW, 9, 3);
  ctx.fill();
  ctx.strokeStyle = '#9F8060';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Dining Table Legs
  ctx.strokeStyle = '#A88C6D';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(diningX + 12, diningY + 9);
  ctx.lineTo(diningX + 8, diningY + diningH + 15);
  ctx.moveTo(diningX + diningW - 12, diningY + 9);
  ctx.lineTo(diningX + diningW - 8, diningY + diningH + 15);
  ctx.stroke();

  // Dining Chairs (minimalist curved backs)
  const chairPositions = [diningX - 18, diningX + 28, diningX + diningW - 32, diningX + diningW + 12];
  chairPositions.forEach((cx) => {
    ctx.strokeStyle = '#8E7356';
    ctx.lineWidth = 2.5;
    // Chair back
    ctx.beginPath();
    ctx.arc(cx, diningY - 6, 12, Math.PI, 0, false);
    ctx.stroke();
    // Chair seat
    ctx.fillStyle = '#D6BFA5';
    ctx.fillRect(cx - 10, diningY + 2, 20, 4);
    // Chair legs
    ctx.beginPath();
    ctx.moveTo(cx - 8, diningY + 6);
    ctx.lineTo(cx - 9, diningY + diningH + 12);
    ctx.moveTo(cx + 8, diningY + 6);
    ctx.lineTo(cx + 9, diningY + diningH + 12);
    ctx.stroke();
  });

  // 8. Modern Luxury Cream Fabric Sofa with Cushions (Right area: x 62% ~ 82%)
  const sofaX = width * 0.64;
  const sofaY = height * 0.485;
  const sofaW = width * 0.16;
  const sofaH = height * 0.08;

  // Sofa Shadow on oak floor
  ctx.fillStyle = 'rgba(40, 25, 15, 0.35)';
  ctx.beginPath();
  ctx.ellipse(sofaX + sofaW * 0.5, sofaY + sofaH + 8, sofaW * 0.52, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sofa Base & Lower Cushions (Cream / Beige textured fabric)
  ctx.fillStyle = '#E8E2D7';
  ctx.beginPath();
  ctx.roundRect(sofaX, sofaY + sofaH * 0.35, sofaW, sofaH * 0.65, 8);
  ctx.fill();
  ctx.strokeStyle = '#D1C8B9';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Sofa Backrest & Pillows
  ctx.fillStyle = '#F2ECE2';
  ctx.beginPath();
  ctx.roundRect(sofaX + 6, sofaY, sofaW - 12, sofaH * 0.45, [12, 12, 4, 4]);
  ctx.fill();

  // Individual seat cushions
  const cushionW = (sofaW - 16) / 3;
  for (let k = 0; k < 3; k++) {
    const kx = sofaX + 8 + k * cushionW;
    ctx.strokeStyle = '#D3CABA';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(kx, sofaY + sofaH * 0.35, cushionW, sofaH * 0.58, 4);
    ctx.stroke();
  }

  // Accent throw pillows (Warm caramel & charcoal tone)
  ctx.fillStyle = '#C29871'; // Caramel warm pillow
  ctx.beginPath();
  ctx.roundRect(sofaX + 16, sofaY + sofaH * 0.12, 28, 24, 5);
  ctx.fill();

  ctx.fillStyle = '#5A5652'; // Charcoal contrast pillow
  ctx.beginPath();
  ctx.roundRect(sofaX + sofaW - 46, sofaY + sofaH * 0.12, 28, 24, 5);
  ctx.fill();

  // Low Modern Coffee Table in front of Sofa
  const tableX = sofaX + sofaW * 0.25;
  const tableY = sofaY + sofaH + 4;
  ctx.fillStyle = '#2A2724'; // Dark smoked oak low plinth table
  ctx.beginPath();
  ctx.roundRect(tableX, tableY, sofaW * 0.5, 12, 3);
  ctx.fill();

  // 9. BUGA ARCHITECTURAL SPATIAL LABEL (Subtle Nadir)
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.font = 'bold 22px Outfit, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BUGA DESIGN STUDIO · 360° ARCHITECTURAL RENDERING', width * 0.5, height * 0.93);
  ctx.font = '13px Outfit, sans-serif';
  ctx.fillText('LOTTE GALLERYUM CENTUM · 67PY LUXURY RESIDENCE', width * 0.5, height * 0.96);
  ctx.restore();

  return canvas.toDataURL('image/jpeg', 0.92);
}

