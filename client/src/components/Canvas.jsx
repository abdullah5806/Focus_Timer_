import { useEffect, useRef, useState } from 'react';
import {
  Save,
  Sparkles,
  Move,
  CheckCircle2,
  Layers
} from 'lucide-react';
import { apiService } from '../services/api';
import { soundFX } from '../services/soundEngine';

const EMPTY_ITEMS = [];

export function DormCanvas({ inventory = EMPTY_ITEMS, equippedItems = EMPTY_ITEMS, onItemsChanged }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  // Dragging state
  const [items, setItems] = useState([]);
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [savedNotice, setSavedNotice] = useState(false);
  const [layoutError, setLayoutError] = useState('');
  const [roomTheme, setRoomTheme] = useState('orchid-eggplant');

  // Initialize local items from inventory or equippedItems prop
  useEffect(() => {
    const source = inventory.length > 0 ? inventory : equippedItems;
    const frame = requestAnimationFrame(() => setItems(source.map((item) => ({ ...item }))));
    return () => cancelAnimationFrame(frame);
  }, [inventory, equippedItems]);

  // Main 60 FPS Canvas Rendering Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationFrameId;
    let time = 0;

    // Steam particles for coffee machine
    const steamParticles = Array.from({ length: 15 }, () => ({
      x: 0,
      y: 0,
      radius: Math.random() * 3 + 1,
      speedY: Math.random() * 0.8 + 0.3,
      alpha: Math.random() * 0.7 + 0.1,
      life: Math.random() * 100
    }));

    const render = () => {
      time += 0.03;
      const width = canvas.width;
      const height = canvas.height;

      ctx.clearRect(0, 0, width, height);

      // --- 1. WALLS & ROOM BACKGROUND ---
      // Theme-based wall gradients
      const wallGrad = ctx.createLinearGradient(0, 0, width, height * 0.7);
      if (roomTheme === 'orchid-eggplant') {
        wallGrad.addColorStop(0, '#281a32');
        wallGrad.addColorStop(0.6, '#211329');
        wallGrad.addColorStop(1, '#160d1d');
      } else if (roomTheme === 'orchid-dusk') {
        wallGrad.addColorStop(0, '#35213e');
        wallGrad.addColorStop(0.6, '#261930');
        wallGrad.addColorStop(1, '#180f20');
      } else {
        wallGrad.addColorStop(0, '#32203d');
        wallGrad.addColorStop(0.6, '#211329');
        wallGrad.addColorStop(1, '#160d1d');
      }
      ctx.fillStyle = wallGrad;
      ctx.fillRect(0, 0, width, height);

      // Room Corner Line (Isometric depth corner)
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.08)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(width / 2, 0);
      ctx.lineTo(width / 2, 280);
      ctx.stroke();

      // Floor boundary lines (Back walls baseboards)
      ctx.beginPath();
      ctx.moveTo(0, 240);
      ctx.lineTo(width / 2, 280);
      ctx.lineTo(width, 240);
      ctx.strokeStyle = 'rgba(197, 138, 217, 0.35)'; // Bronze trim line
      ctx.lineWidth = 3;
      ctx.stroke();

      // --- 2. ISOMETRIC FLOOR TILES ---
      // Draw isometric diamond floor grid
      const tileWidth = 70;
      const tileHeight = 35;
      const originX = width / 2;
      const originY = 280;

      for (let x = -8; x <= 8; x++) {
        for (let y = 0; y <= 8; y++) {
          const isoX = originX + (x - y) * (tileWidth / 2);
          const isoY = originY + (x + y) * (tileHeight / 2);

          if (isoY >= 260 && isoY <= height) {
            ctx.beginPath();
            ctx.moveTo(isoX, isoY);
            ctx.lineTo(isoX + tileWidth / 2, isoY + tileHeight / 2);
            ctx.lineTo(isoX, isoY + tileHeight);
            ctx.lineTo(isoX - tileWidth / 2, isoY + tileHeight / 2);
            ctx.closePath();

            // Subtle eggplant checkerboard floor
            const isAlt = (x + y) % 2 === 0;
            ctx.fillStyle = isAlt ? '#2d1c37' : '#211329';
            ctx.fill();

            ctx.strokeStyle = 'rgba(226, 232, 240, 0.04)';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }

      // --- 3. AMBIENT WINDOW LOOKOUT ---
      // Futuristic / Steampunk arched metallic window
      const winX = 60;
      const winY = 40;
      const winW = 160;
      const winH = 150;

      // Window Frame (Silver & Bronze rivets)
      ctx.fillStyle = '#1a1021';
      ctx.fillRect(winX, winY, winW, winH);

      // Night sky with subtle twinkling stars & gentle rain in window
      const skyGrad = ctx.createLinearGradient(winX, winY, winX, winY + winH);
      skyGrad.addColorStop(0, '#211329');
      skyGrad.addColorStop(1, '#32203d');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(winX + 4, winY + 4, winW - 8, winH - 8);

      // Animated raindrops outside window
      ctx.strokeStyle = 'rgba(255, 135, 91, 0.4)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 8; i++) {
        const rx = winX + 10 + ((i * 22 + time * 40) % (winW - 20));
        const ry = winY + 10 + ((i * 35 + time * 120) % (winH - 25));
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 2, ry + 10);
        ctx.stroke();
      }

      // Window mullions (Bronze frame)
      ctx.strokeStyle = '#c58ad9';
      ctx.lineWidth = 3;
      ctx.strokeRect(winX, winY, winW, winH);
      ctx.beginPath();
      ctx.moveTo(winX + winW / 2, winY);
      ctx.lineTo(winX + winW / 2, winY + winH);
      ctx.moveTo(winX, winY + winH / 2);
      ctx.lineTo(winX + winW, winY + winH / 2);
      ctx.stroke();

      // --- 4. STATIC DEVELOPER DESK ---
      // Heavy solid walnut and brushed bronze trim desk
      const deskX = 140;
      const deskY = 240;
      const deskW = 540;
      const deskH = 100;

      // Drop shadow underneath desk
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.beginPath();
      ctx.ellipse(deskX + deskW / 2, deskY + deskH + 50, deskW * 0.48, 30, 0, 0, Math.PI * 2);
      ctx.fill();

      // Desk Sturdy Legs (Silver & Bronze brushed steel)
      ctx.fillStyle = '#44334d';
      ctx.fillRect(deskX + 30, deskY + deskH, 16, 70);
      ctx.fillRect(deskX + deskW - 46, deskY + deskH, 16, 70);
      // Bronze leg cap accents
      ctx.fillStyle = '#c58ad9';
      ctx.fillRect(deskX + 28, deskY + deskH + 60, 20, 10);
      ctx.fillRect(deskX + deskW - 48, deskY + deskH + 60, 20, 10);

      // Desk Top Surface (Rich wood grain with metallic bevel)
      const woodGrad = ctx.createLinearGradient(deskX, deskY, deskX, deskY + deskH);
      woodGrad.addColorStop(0, '#5a2a0a');
      woodGrad.addColorStop(0.5, '#451e06');
      woodGrad.addColorStop(1, '#2c1203');
      ctx.fillStyle = woodGrad;
      ctx.beginPath();
      ctx.roundRect(deskX, deskY, deskW, deskH, 12);
      ctx.fill();

      // Desk Bronze Front Bevel / Lip
      ctx.fillStyle = '#c58ad9';
      ctx.fillRect(deskX, deskY + deskH - 6, deskW, 6);
      ctx.fillStyle = '#f1c8f6';
      ctx.fillRect(deskX, deskY + deskH - 7, deskW, 1.5);

      // Desk Mat (Silver & Charcoal Felt)
      ctx.fillStyle = '#261930';
      ctx.beginPath();
      ctx.roundRect(deskX + 70, deskY + 12, deskW - 140, deskH - 24, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 135, 91, 0.35)'; // Patina stitched border
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Mechanical Keyboard on Desk Mat
      const kbX = deskX + deskW / 2 - 70;
      const kbY = deskY + 45;
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(kbX, kbY, 140, 36, 4);
      ctx.fill();
      ctx.strokeStyle = '#c58ad9';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Keycaps layout
      ctx.fillStyle = '#475569';
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 12; c++) {
          ctx.fillRect(kbX + 6 + c * 10.5, kbY + 5 + r * 9, 8, 7);
        }
      }
      // Glowing spacebar (Patina teal)
      ctx.fillStyle = '#ff875b';
      ctx.fillRect(kbX + 40, kbY + 24, 60, 6);

      // Mouse on mat
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(kbX + 155, kbY + 6, 18, 28, 9);
      ctx.fill();
      ctx.strokeStyle = '#ff875b';
      ctx.stroke();

      // --- 5. RENDER EQUIPPED ITEMS & ANIMATIONS ---
      items.forEach((item) => {
        if (!item.equipped || item.type === 'THEME') return;

        const x = item.posX || 300;
        const y = item.posY || 200;
        const isSelected = selectedItemId === item.id;

        // Selection highlight ring when dragging or clicked
        if (isSelected) {
          ctx.strokeStyle = '#ff875b';
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(x, y, 42, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Render each item type with high-fidelity canvas graphics
        if (item.type === 'LAMP') {
          // Patina Banker's Brass Lamp with Warm Light Cone
          // Lamp base
          ctx.fillStyle = '#c58ad9';
          ctx.beginPath();
          ctx.ellipse(x, y + 25, 20, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#f1c8f6';
          ctx.stroke();

          // Curved Brass Stem
          ctx.strokeStyle = '#c58ad9';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(x, y + 25);
          ctx.quadraticCurveTo(x - 12, y - 5, x, y - 25);
          ctx.stroke();

          // Verdigris Green Patina Hood
          const hoodGrad = ctx.createLinearGradient(x - 22, y - 30, x + 22, y - 20);
          hoodGrad.addColorStop(0, '#704080');
          hoodGrad.addColorStop(0.5, '#ff6b35');
          hoodGrad.addColorStop(1, '#482253');
          ctx.fillStyle = hoodGrad;
          ctx.beginPath();
          ctx.roundRect(x - 24, y - 32, 48, 16, 8);
          ctx.fill();
          ctx.strokeStyle = '#c58ad9';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Warm Ambient Glow & Volumetric Cone
          const glowGrad = ctx.createRadialGradient(x, y - 20, 5, x, y + 20, 95);
          glowGrad.addColorStop(0, 'rgba(245, 158, 11, 0.45)');
          glowGrad.addColorStop(0.6, 'rgba(245, 158, 11, 0.15)');
          glowGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
          ctx.fillStyle = glowGrad;
          ctx.beginPath();
          ctx.arc(x, y - 5, 95, 0, Math.PI * 2);
          ctx.fill();

        } else if (item.type === 'MONITOR') {
          // Dual Curved Silver Frameless Displays with Live Matrix / Code Feed
          const monW = 220;
          const monH = 95;
          const monLeft = x - monW / 2;
          const monTop = y - monH;

          // Heavy Brushed Aluminum Stand
          ctx.fillStyle = '#64748b';
          ctx.fillRect(x - 6, y - 10, 12, 35);
          ctx.fillStyle = '#94a3b8';
          ctx.beginPath();
          ctx.ellipse(x, y + 24, 30, 8, 0, 0, Math.PI * 2);
          ctx.fill();

          // Bezel & Screen Outer Frame
          ctx.fillStyle = '#160d1d';
          ctx.beginPath();
          ctx.roundRect(monLeft, monTop, monW, monH, 8);
          ctx.fill();
          ctx.strokeStyle = '#c58ad9';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Screen Glass
          const screenGrad = ctx.createLinearGradient(monLeft, monTop, monLeft, monTop + monH);
          screenGrad.addColorStop(0, '#211329');
          screenGrad.addColorStop(1, '#160d1d');
          ctx.fillStyle = screenGrad;
          ctx.beginPath();
          ctx.roundRect(monLeft + 4, monTop + 4, monW - 8, monH - 8, 6);
          ctx.fill();

          // Live scrolling terminal text animation (Patina green-teal)
          ctx.fillStyle = '#ff875b';
          ctx.font = '8px monospace';
          const codeLines = [
            '// FocusTimer v2.0 Engine Live',
            'const streak = selfRegulation.track();',
            'await blocker.enforce({ rules: "ALL" });',
            'session.coinsEarned += 10; // FLOW',
            'git commit -m "deep work completed"'
          ];
          for (let i = 0; i < codeLines.length; i++) {
            const lineY = monTop + 18 + i * 14 + ((time * 8) % 12);
            if (lineY < monTop + monH - 8) {
              ctx.fillText(codeLines[i], monLeft + 12, lineY);
            }
          }

          // Screen glow reflection on desk
          const screenReflect = ctx.createRadialGradient(x, y, 10, x, y + 20, 70);
          screenReflect.addColorStop(0, 'rgba(255, 135, 91, 0.2)');
          screenReflect.addColorStop(1, 'rgba(255, 135, 91, 0)');
          ctx.fillStyle = screenReflect;
          ctx.beginPath();
          ctx.ellipse(x, y + 10, 80, 20, 0, 0, Math.PI * 2);
          ctx.fill();

        } else if (item.type === 'PLANT') {
          // Lush Bonsai & Pothos inside Verdigris Patina Planter
          // Planter Pot
          ctx.fillStyle = '#ff6b35';
          ctx.beginPath();
          ctx.moveTo(x - 18, y + 15);
          ctx.lineTo(x + 18, y + 15);
          ctx.lineTo(x + 13, y + 36);
          ctx.lineTo(x - 13, y + 36);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#c58ad9';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Lush Foliage Leaves (Layered curved stems)
          const leafColors = ['#166534', '#15803d', '#22c55e', '#4ade80'];
          for (let i = 0; i < 9; i++) {
            const angle = (i * Math.PI) / 4.5 + Math.sin(time + i) * 0.05;
            const lx = x + Math.cos(angle) * (18 + (i % 3) * 6);
            const ly = y + 5 + Math.sin(angle) * (18 + (i % 3) * 6);

            ctx.fillStyle = leafColors[i % leafColors.length];
            ctx.beginPath();
            ctx.ellipse(lx, ly, 10, 6, angle, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#052e16';
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }

        } else if (item.type === 'CLOCK') {
          // Steampunk Bronze Chronometer with Rotating Gears
          ctx.fillStyle = '#1e293b';
          ctx.beginPath();
          ctx.arc(x, y, 22, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#c58ad9';
          ctx.lineWidth = 3;
          ctx.stroke();

          // Inner watch face
          ctx.fillStyle = '#281a32';
          ctx.beginPath();
          ctx.arc(x, y, 17, 0, Math.PI * 2);
          ctx.fill();

          // Moving ticking hand
          const handAngle = time * 2;
          ctx.strokeStyle = '#f1c8f6';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + Math.cos(handAngle) * 12, y + Math.sin(handAngle) * 12);
          ctx.stroke();

          // Center gear hub
          ctx.fillStyle = '#ff875b';
          ctx.beginPath();
          ctx.arc(x, y, 3, 0, Math.PI * 2);
          ctx.fill();

        } else if (item.type === 'COFFEE') {
          // Steampunk Brass Espresso Machine with rising steam particles
          // Brass Boiler Machine
          ctx.fillStyle = '#c58ad9';
          ctx.beginPath();
          ctx.roundRect(x - 20, y - 10, 40, 45, 6);
          ctx.fill();
          ctx.strokeStyle = '#f1c8f6';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Pressure Gauge
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.arc(x, y + 2, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 1;
          ctx.stroke();

          // Portafilter and espresso cup
          ctx.fillStyle = '#ff875b';
          ctx.fillRect(x - 8, y + 26, 16, 10);

          // Rising steam particles animation
          steamParticles.forEach((p) => {
            p.y -= p.speedY;
            p.alpha -= 0.005;
            if (p.y < -35 || p.alpha <= 0) {
              p.x = (Math.random() - 0.5) * 12;
              p.y = 0;
              p.alpha = Math.random() * 0.5 + 0.2;
            }
            ctx.fillStyle = `rgba(226, 232, 240, ${p.alpha})`;
            ctx.beginPath();
            ctx.arc(x + p.x, y + 20 + p.y, p.radius, 0, Math.PI * 2);
            ctx.fill();
          });

        } else if (item.type === 'AUDIO') {
          // Brushed Pewter Studio Monitors with pulsating speaker cone
          ctx.fillStyle = '#44334d';
          ctx.beginPath();
          ctx.roundRect(x - 16, y - 15, 32, 50, 6);
          ctx.fill();
          ctx.strokeStyle = '#c58ad9';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Upper tweeter
          ctx.fillStyle = '#f1c8f6';
          ctx.beginPath();
          ctx.arc(x, y - 2, 5, 0, Math.PI * 2);
          ctx.fill();

          // Main woofer cone with subtle pulse
          const pulse = Math.sin(time * 6) * 1.5;
          ctx.fillStyle = '#281a32';
          ctx.beginPath();
          ctx.arc(x, y + 18, 10 + pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ff875b';
          ctx.lineWidth = 1.5;
          ctx.stroke();

        } else if (item.type === 'CHAIR') {
          // Executive Leather Armchair with Silver base
          ctx.fillStyle = '#78350f'; // Cognac tufted back
          ctx.beginPath();
          ctx.roundRect(x - 24, y - 40, 48, 50, 10);
          ctx.fill();
          ctx.strokeStyle = '#c58ad9';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Cushion Seat
          ctx.fillStyle = '#92400e';
          ctx.beginPath();
          ctx.roundRect(x - 26, y + 5, 52, 20, 6);
          ctx.fill();

          // Silver Swivel Stem & Legs
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(x, y + 25);
          ctx.lineTo(x, y + 50);
          ctx.stroke();
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x - 20, y + 50);
          ctx.lineTo(x + 20, y + 50);
          ctx.stroke();
        }
      });

      // --- 6. FLOATING HUD STATS ON CANVAS ---
      ctx.fillStyle = 'rgba(15, 22, 34, 0.75)';
      ctx.beginPath();
      ctx.roundRect(20, height - 45, 230, 30, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.12)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#f1c8f6';
      ctx.font = '10px monospace';
      ctx.fillText(`60 FPS • ${items.filter((i) => i.equipped).length} Equipped • Click/Drag to Place`, 30, height - 26);

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [items, roomTheme, selectedItemId]);

  // --- DRAG AND DROP HANDLERS ---
  const handleMouseDown = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mouseX = (e.clientX - rect.left) * scaleX;
    const mouseY = (e.clientY - rect.top) * scaleY;

    // Find clicked item
    for (let i = items.length - 1; i >= 0; i--) {
      const item = items[i];
      if (!item.equipped || item.type === 'THEME') continue;
      const dx = mouseX - item.posX;
      const dy = mouseY - item.posY;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist <= 40) {
        setSelectedItemId(item.id);
        setIsDragging(true);
        setDragOffset({ x: dx, y: dy });
        soundFX.playClick();
        return;
      }
    }

    setSelectedItemId(null);
  };

  const handleMouseMove = (e) => {
    if (!isDragging || !selectedItemId) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mouseX = (e.clientX - rect.left) * scaleX;
    const mouseY = (e.clientY - rect.top) * scaleY;

    setItems((prev) =>
      prev.map((it) => {
        if (it.id === selectedItemId) {
          return {
            ...it,
            posX: Math.max(80, Math.min(canvas.width - 80, Math.round(mouseX - dragOffset.x))),
            posY: Math.max(100, Math.min(canvas.height - 80, Math.round(mouseY - dragOffset.y)))
          };
        }
        return it;
      })
    );
  };

  const handleMouseUp = async () => {
    if (isDragging && selectedItemId) {
      const targetItem = items.find((it) => it.id === selectedItemId);
      if (targetItem) {
        try {
          await apiService.updateItemPosition(
            targetItem.id,
            targetItem.posX,
            targetItem.posY,
            targetItem.gridX,
            targetItem.gridY
          );
          setLayoutError('');
        } catch (error) {
          setLayoutError(error.message);
        }
      }
    }
    setIsDragging(false);
  };

  // Toggle Equip state of an item
  const handleToggleEquip = async (itemId, currentEquipped) => {
    soundFX.playClick();
    const nextEquipped = !currentEquipped;
    try {
      await apiService.toggleEquipItem(itemId, nextEquipped);
      setItems((prev) =>
        prev.map((it) => (it.id === itemId ? { ...it, equipped: nextEquipped } : it))
      );
      if (onItemsChanged) onItemsChanged();
      setLayoutError('');
    } catch (error) {
      setLayoutError(error.message);
    }
  };

  // Save full room layout
  const handleSaveLayout = async () => {
    soundFX.playCoin();
    try {
      await Promise.all(items.map((item) => apiService.updateItemPosition(
        item.id,
        item.posX,
        item.posY,
        item.gridX,
        item.gridY
      )));
      setLayoutError('');
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } catch (error) {
      setLayoutError(error.message);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center py-8 px-4 max-w-5xl mx-auto" ref={containerRef}>
      
      {/* Workspace Header & Customizer Bar */}
      <div className="w-full flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#c58ad9]" />
            Your Workspace
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            60 FPS HTML5 Canvas Engine • Drag gear on desk & save custom coordinates
          </p>
        </div>

        {/* Room Theme Selector & Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center bg-[#24162d] border border-slate-700/60 p-1 rounded-xl text-xs">
            <span className="text-[10px] text-slate-400 font-mono px-2 uppercase">Theme:</span>
            {[
              { id: 'orchid-eggplant', label: 'Orchid Night' },
              { id: 'orchid-dusk', label: 'Orchid Dusk' },
              { id: 'signal-glow', label: 'Signal Glow' }
            ].map((theme) => (
              <button
                key={theme.id}
                onClick={() => {
                  soundFX.playClick();
                  setRoomTheme(theme.id);
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-all ${
                  roomTheme === theme.id
                    ? 'bg-[#c58ad9] text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {theme.label}
              </button>
            ))}
          </div>

          <button
            onClick={handleSaveLayout}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bronze-gradient-btn text-white text-xs font-bold shadow-md cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {savedNotice ? 'Saved!' : 'Save Layout'}
          </button>
        </div>
      </div>

      {/* Main Canvas Container with Silver & Bronze Patina Frame */}
      <div className="relative w-full silver-card p-3 sm:p-4 rounded-3xl overflow-hidden shadow-2xl">
        {layoutError && (
          <p className="mb-3 rounded-xl border border-orange-400/30 bg-orange-950/30 px-3 py-2 text-xs text-orange-100" role="alert">
            {layoutError}
          </p>
        )}
        <canvas
          ref={canvasRef}
          width={820}
          height={480}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          className="w-full h-auto rounded-2xl bg-[#160d1d] border border-slate-700/50 cursor-grab active:cursor-grabbing block select-none"
        />

        {savedNotice && (
          <div className="absolute top-8 right-8 bg-[#291833] border border-[#ff6b35] text-[#ff875b] px-4 py-2 rounded-xl text-xs font-bold shadow-xl flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-[#ff875b]" />
            Room Layout Synchronized to SQLite
          </div>
        )}
      </div>

      {/* Equipped Gear Drawer & Inventory Placement Bar */}
      <div className="w-full mt-4 p-4 silver-card rounded-2xl">
        <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-200 uppercase tracking-wider">
            <Sparkles className="w-4 h-4 text-[#f1c8f6]" />
            Unlocked Workspace Gear ({items.filter((i) => i.isUnlocked).length} Unlocked)
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Click to toggle item in room
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
          {items.map((item) => (
            <div
              key={item.id}
              onClick={() => item.isUnlocked && handleToggleEquip(item.id, item.equipped)}
              className={`p-2.5 rounded-xl border flex flex-col justify-between transition-all cursor-pointer ${
                item.isUnlocked
                  ? item.equipped
                    ? 'bg-[#2d1c37] border-[#ff6b35]/60 text-slate-100 shadow-sm'
                    : 'bg-[#261930] border-slate-700 text-slate-400 hover:border-slate-600'
                  : 'bg-[#160d1d]/70 border-slate-800/60 opacity-50 cursor-not-allowed'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[9px] font-mono font-bold text-[#f1c8f6] uppercase">
                  {item.type}
                </span>
                {item.equipped && (
                  <span className="w-2 h-2 rounded-full bg-[#ff875b] shadow-[0_0_6px_#ff875b]" />
                )}
              </div>
              <div className="text-xs font-semibold truncate text-slate-200">{item.name}</div>
              <div className="mt-2 text-[10px] font-mono flex items-center justify-between">
                <span>{item.isUnlocked ? (item.equipped ? 'Equipped' : 'Stowed') : 'Locked'}</span>
                {item.isUnlocked && item.equipped && <Move className="w-3 h-3 text-slate-400" />}
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
