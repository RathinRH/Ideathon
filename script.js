// ===== CURSOR =====
const isTouch = window.matchMedia('(pointer: coarse)').matches;
const cursor = document.getElementById('cursor');
if (!isTouch && cursor) {
    document.documentElement.style.cursor = 'none';
    document.addEventListener('mousemove', (e) => {
        gsap.to(cursor, { x: e.clientX, y: e.clientY, xPercent: -50, yPercent: -50, duration: 0.05, ease: 'power2.out' });
    });
    document.addEventListener('mousedown', () => cursor.classList.add('active'));
    document.addEventListener('mouseup', () => cursor.classList.remove('active'));
}

// ===== NAVBAR SCROLL =====
window.addEventListener('scroll', () => {
    document.getElementById('navbar').classList.toggle('scrolled', window.scrollY > 60);
});

// ===== MOBILE DRAWER =====
function closeDrawer() {
    document.getElementById('nav-drawer').classList.remove('open');
}
document.getElementById('nav-toggle').addEventListener('click', () => {
    document.getElementById('nav-drawer').classList.toggle('open');
});

// ===== LOADING SCREEN =====
window.addEventListener('load', () => {
    let pct = 0;
    const pctEl = document.getElementById('loading-pct');
    const interval = setInterval(() => {
        pct = Math.min(pct + Math.random() * 8 + 2, 99);
        if (pctEl) pctEl.textContent = Math.floor(pct) + '%';
    }, 100);
    setTimeout(() => {
        clearInterval(interval);
        if (pctEl) pctEl.textContent = '100%';
        gsap.to('#loading-screen', {
            opacity: 0, duration: 1, delay: 0.3,
            onComplete: () => {
                document.getElementById('loading-screen').style.display = 'none';
                initGSAP();
            }
        });
    }, 3200);
});

// ============================================================
// Canvas War Scene — Clean, Fewer But Impactful Animations
// ============================================================
const canvas = document.getElementById('war-canvas');
const ctx = canvas.getContext('2d');
let width, height, objects = [];

function resize() { width = canvas.width = window.innerWidth; height = canvas.height = window.innerHeight; }
window.addEventListener('resize', resize);
resize();

// --- Particle (smoke + fire) ---
class Particle {
    constructor(x, y, color, size, velocity, life, type = 'fire') {
        this.x = x; this.y = y; this.color = color; this.size = size;
        this.velocity = velocity; this.life = life; this.maxLife = life;
        this.type = type; this.rotation = Math.random() * Math.PI * 2;
        this.rotateSpeed = (Math.random() - 0.5) * 0.02;
    }
    update() {
        this.x += this.velocity.x; this.y += this.velocity.y;
        this.rotation += this.rotateSpeed;
        this.life -= this.type === 'smoke' ? 0.004 : 0.012;
        if (this.type === 'smoke') { this.size += 0.12; this.velocity.y -= 0.004; }
        else { this.size *= 0.985; }
    }
    draw() {
        const alpha = Math.max(0, this.life / this.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha * (this.type === 'smoke' ? 0.28 : 1);
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        if (this.type === 'fire') {
            const hue = this.life > 0.7 ? 55 : (this.life * 55);
            ctx.fillStyle = `hsl(${hue}, 100%, ${55 + (1 - alpha) * 45}%)`;
            ctx.shadowBlur = 8; ctx.shadowColor = ctx.fillStyle;
            ctx.beginPath(); ctx.arc(0, 0, this.size, 0, Math.PI * 2); ctx.fill();
        } else if (this.type === 'smoke') {
            // Billowy round puffs
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(0, 0, this.size, 0, Math.PI * 2);
            ctx.arc(this.size * 0.55, -this.size * 0.1, this.size * 0.7, 0, Math.PI * 2);
            ctx.arc(-this.size * 0.55, this.size * 0.1, this.size * 0.65, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
}

/// --- MIMO Loot Drop ---
class MimoLoot {
    constructor(x, y, vx) {
        this.x = x;
        this.y = y;
        this.vx = vx * 0.3; // retain some forward momentum
        this.vy = 0;
        this.angle = 0;
        this.swing = Math.random() * Math.PI * 2;
        this.active = true;
        const isMobile = window.innerWidth < 768;
        this.groundY = height - (isMobile ? (40 + Math.random() * 30) : (80 + Math.random() * 60));
        this.isLanded = false;
        this.landTimer = 600; // time it stays on ground pulsing
    }
    update() {
        if (!this.active) return;
        if (!this.isLanded) {
            this.vy += 0.04; // gravity
            if (this.vy > 2.5) this.vy = 2.5; // parachute terminal velocity
            this.y += this.vy;
            this.x += this.vx;
            this.vx *= 0.98; // air resistance
            
            this.swing += 0.05;
            this.angle = Math.sin(this.swing) * 0.15; // parachute sway
            this.x += Math.sin(this.swing * 0.5) * 0.3; // wind drift
            
            if (this.y >= this.groundY) {
                this.isLanded = true;
                this.y = this.groundY;
                this.angle = 0;
                // Dust impact
                for(let i=0; i<10; i++){
                    objects.push(new Particle(this.x, this.y, 'rgba(200,200,200,0.5)', Math.random()*3+2, {x: (Math.random()-0.5)*2, y: -Math.random()}, 1, 'smoke'));
                }
            }
        } else {
            this.landTimer--;
            if (this.landTimer <= 0) this.active = false;
        }
    }
    draw() {
        if (!this.active) return;
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);

        // Draw Parachute if falling
        if (!this.isLanded) {
            ctx.strokeStyle = 'rgba(255,255,255,0.5)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(-10, -10); ctx.lineTo(-20, -35);
            ctx.moveTo(10, -10); ctx.lineTo(20, -35);
            ctx.moveTo(0, -10); ctx.lineTo(0, -35);
            ctx.stroke();

            ctx.fillStyle = 'rgba(57, 255, 20, 0.15)';
            ctx.strokeStyle = '#39ff14';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, -35, 25, Math.PI, 0); // canopy
            ctx.fill();
            ctx.stroke();
            
            // Parachute glow
            ctx.shadowColor = '#39ff14';
            ctx.shadowBlur = 10;
            ctx.stroke();
            ctx.shadowBlur = 0;
        }

        // Draw Crate
        ctx.fillStyle = '#111';
        ctx.strokeStyle = '#222';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.rect(-18, -12, 36, 24);
        ctx.fill();
        ctx.stroke();
        
        // Straps
        ctx.strokeStyle = '#ff4500';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(-10, -12); ctx.lineTo(-10, 12); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(10, -12); ctx.lineTo(10, 12); ctx.stroke();

        // Draw glowing MIMO text
        ctx.font = 'bold 11px "Orbitron"';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        const glow = this.isLanded ? (0.5 + Math.sin(Date.now() * 0.005) * 0.5) : 1;
        ctx.shadowColor = '#39ff14';
        ctx.shadowBlur = 12 * glow;
        ctx.fillStyle = '#39ff14';
        ctx.fillText('MIMO', 0, 1);
        ctx.shadowBlur = 0;

        ctx.restore();
    }
}

// --- Fighter Jet (visible metallic silhouette) ---
class FighterJet {
    constructor() { this.reset(); this.navBlink = 0; }
    reset() {
        this.side = Math.random() > 0.5 ? 1 : -1;
        this.x = this.side === 1 ? -300 : width + 300;
        this.y = 55 + Math.random() * (height * 0.32);
        this.speed = (8 + Math.random() * 4) * this.side;
        this.angle = (Math.random() - 0.5) * 0.05;
        this.hasDroppedLoot = false;
    }
    update() {
        this.x += this.speed;
        this.y += Math.sin(this.x * 0.003) * 0.7;
        
        if (!this.hasDroppedLoot && this.x > width * 0.25 && this.x < width * 0.75 && Math.random() < 0.01) {
            this.hasDroppedLoot = true;
            objects.push(new MimoLoot(this.x, this.y, this.speed));
        }

        this.navBlink = (this.navBlink + 1) % 40;
        // Bright contrail — white/light-blue puffs
        if (Math.random() > 0.35) {
            objects.push(new Particle(
                this.x - 56 * this.side + (Math.random()-0.5)*4,
                this.y + (Math.random()-0.5)*3,
                'rgba(180,220,255,0.6)', 3 + Math.random()*2,
                { x: -this.side * (1.2 + Math.random()*0.5), y: (Math.random()-0.5)*0.4 },
                0.9, 'smoke'
            ));
        }
        // Orange afterburner core
        if (Math.random() > 0.5) {
            objects.push(new Particle(
                this.x - 50 * this.side, this.y,
                '#ff8c00', 2,
                { x: -this.side * 2, y: (Math.random()-0.5)*0.3 },
                0.4, 'fire'
            ));
        }
        if ((this.side === 1 && this.x > width + 400) || (this.side === -1 && this.x < -400)) this.reset();
    }
    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle + (this.side === -1 ? Math.PI : 0));

        // --- Main fuselage: metallic light-grey gradient ---
        const body = ctx.createLinearGradient(0, -12, 0, 12);
        body.addColorStop(0, '#c8d4e0');
        body.addColorStop(0.45, '#8fa8c0');
        body.addColorStop(1, '#4a6070');
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.moveTo(58, 0);    // nose
        ctx.lineTo(12, -8);
        ctx.lineTo(-28, -30); // left wing leading
        ctx.lineTo(-20, -8);
        ctx.lineTo(-50, -10); // left stabilizer
        ctx.lineTo(-46, 0);
        ctx.lineTo(-50, 10);  // right stabilizer
        ctx.lineTo(-20, 8);
        ctx.lineTo(-28, 30);  // right wing leading
        ctx.lineTo(12, 8);
        ctx.closePath();
        ctx.fill();

        // Wing accent — darker stripe
        ctx.fillStyle = 'rgba(40,60,80,0.6)';
        ctx.beginPath();
        ctx.moveTo(0, -5); ctx.lineTo(-28, -30); ctx.lineTo(-20, -8); ctx.closePath(); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, 5); ctx.lineTo(-28, 30); ctx.lineTo(-20, 8); ctx.closePath(); ctx.fill();

        // --- Cockpit canopy (cyan tinted glass) ---
        const cg = ctx.createRadialGradient(18, -3, 0, 18, -2, 12);
        cg.addColorStop(0, 'rgba(120,220,255,0.95)');
        cg.addColorStop(0.6, 'rgba(60,140,200,0.7)');
        cg.addColorStop(1, 'rgba(20,60,100,0.3)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(18, 0, 12, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // --- Afterburner glow (bright orange-blue core) ---
        const ag = ctx.createRadialGradient(-46, 0, 0, -46, 0, 16);
        ag.addColorStop(0, '#ffffff');
        ag.addColorStop(0.3, '#ffcc44');
        ag.addColorStop(0.65, '#ff6600');
        ag.addColorStop(1, 'transparent');
        ctx.fillStyle = ag;
        ctx.beginPath(); ctx.arc(-46, 0, 16, 0, Math.PI * 2); ctx.fill();

        // --- Navigation lights (blink) ---
        const blinkOn = this.navBlink < 20;
        // Red on left wingtip
        ctx.fillStyle = blinkOn ? 'rgba(255,50,50,0.95)' : 'rgba(255,50,50,0.15)';
        ctx.shadowBlur = blinkOn ? 8 : 0; ctx.shadowColor = '#ff3333';
        ctx.beginPath(); ctx.arc(-26, -29, 3, 0, Math.PI * 2); ctx.fill();
        // Green on right wingtip
        ctx.fillStyle = blinkOn ? 'rgba(50,255,120,0.95)' : 'rgba(50,255,120,0.15)';
        ctx.shadowColor = '#33ff77';
        ctx.beginPath(); ctx.arc(-26, 29, 3, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;

        // Edge highlight (top specular)
        ctx.strokeStyle = 'rgba(200,230,255,0.4)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(58, 0); ctx.lineTo(12, -8); ctx.lineTo(-28, -30);
        ctx.stroke();

        ctx.restore();
    }
}

// --- Tank (2 max, moving towards each other) ---
class Tank {
    constructor(fixedSide) { this.fixedSide = fixedSide; this.reset(); }
    reset() {
        this.side = this.fixedSide !== undefined ? this.fixedSide : (Math.random() > 0.5 ? 1 : -1);
        this.x = this.side === 1 ? -180 : width + 180;
        
        const isMobile = window.innerWidth < 768;
        // Place them near the absolute bottom so they don't overlap centered text on mobile
        const bottomOffset = isMobile ? (40 + Math.random() * 30) : (80 + Math.random() * 60);
        this.y = height - bottomOffset;
        
        this.speed = (0.15 + Math.random() * 0.2) * this.side; // Very slow moving towards each other
        this.turretAngle = 0; // 0 means straight ahead
        this.targetAngle = (Math.random() - 0.5) * 0.15; // Point mostly straight ahead at each other
        this.fireCooldown = Math.floor(Math.random() * 150) + 50; // Quicker initial fire
    }
    update() {
        this.x += this.speed;
        this.turretAngle += (this.targetAngle - this.turretAngle) * 0.05;
        if (Math.random() < 0.02) this.targetAngle = (Math.random() - 0.5) * 0.15;
        if ((this.side === 1 && this.x > width + 220) || (this.side === -1 && this.x < -220)) this.reset();
        this.fireCooldown--;
        if (this.fireCooldown <= 0) { this.fire(); this.fireCooldown = Math.floor(Math.random() * 200) + 100; }
    }
    fire() {
        const scale = window.innerWidth < 768 ? 0.6 : 1;
        const bx = this.x + (50 * scale) * this.side, by = this.y - (16 * scale);
        const ang = this.turretAngle + (this.side === 1 ? 0 : Math.PI);
        objects.push(new MuzzleFlash(bx, by, ang));
        objects.push(new Tracer(bx, by, ang));
    }
    draw() {
        ctx.save(); ctx.translate(this.x, this.y);
        const scale = window.innerWidth < 768 ? 0.6 : 1;
        ctx.scale(scale, scale);
        
        // Chassis
        ctx.fillStyle = '#1b3a1a';
        ctx.beginPath(); ctx.roundRect(-50, -4, 100, 22, 5); ctx.fill();
        // Hull top
        ctx.fillStyle = '#0d1f0d'; ctx.fillRect(-38, -16, 76, 14);
        // Tracks (darker strip)
        ctx.fillStyle = '#0a0a0a'; ctx.fillRect(-50, 12, 100, 6);
        // Turret
        ctx.save(); ctx.translate(0, -16); ctx.rotate(this.turretAngle);
        ctx.fillStyle = '#1b3a1a'; ctx.beginPath(); ctx.roundRect(-18, -12, 36, 18, 4); ctx.fill();
        // Barrel
        ctx.fillStyle = '#050505';
        const barrelDir = this.side === 1 ? 18 : -62;
        ctx.fillRect(barrelDir, -5, 44, 6);
        ctx.restore(); ctx.restore();
    }
}

class Tracer {
    constructor(x, y, angle) {
        this.x = x; this.y = y;
        this.vx = Math.cos(angle) * 14; this.vy = Math.sin(angle) * 14;
        this.life = 1;
    }
    update() { this.x += this.vx; this.y += this.vy; this.life -= 0.014; }
    draw() {
        ctx.save(); ctx.strokeStyle = '#ffe57f'; ctx.lineWidth = 3.5; ctx.globalAlpha = this.life;
        ctx.shadowBlur = 8; ctx.shadowColor = '#ffaa00';
        ctx.beginPath(); ctx.moveTo(this.x, this.y); ctx.lineTo(this.x - this.vx * 2, this.y - this.vy * 2); ctx.stroke();
        ctx.restore();
    }
}

class MuzzleFlash {
    constructor(x, y, angle) { this.x = x; this.y = y; this.angle = angle; this.life = 1; }
    update() { this.life -= 0.12; }
    draw() {
        ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.angle);
        const g = ctx.createRadialGradient(0,0,0,0,0,35);
        g.addColorStop(0,'#fff'); g.addColorStop(0.4,'#ff9800'); g.addColorStop(1,'transparent');
        ctx.fillStyle = g; ctx.globalAlpha = this.life;
        ctx.beginPath(); ctx.arc(0,0,35,-Math.PI/2,Math.PI/2); ctx.lineTo(0,0); ctx.fill();
        ctx.restore();
    }
}

// --- Missile (3 max, visible and deliberate) ---
class Missile {
    constructor() { this.reset(); }
    reset() {
        this.x = Math.random() * width; this.y = -120;
        this.targetX = this.x + (Math.random() - 0.5) * 500;
        this.targetY = height * 0.88;
        const dx = this.targetX - this.x, dy = this.targetY - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        this.speed = 5 + Math.random() * 3;
        this.vx = (dx / dist) * this.speed; this.vy = (dy / dist) * this.speed;
        this.angle = Math.atan2(dy, dx);
    }
    update() {
        this.x += this.vx + Math.cos(this.angle + Math.PI/2) * Math.sin(Date.now() * 0.008) * 0.5;
        this.y += this.vy + Math.sin(this.angle + Math.PI/2) * Math.sin(Date.now() * 0.008) * 0.5;
        // Slim fire trail — every other frame to keep particle count low
        if (Math.random() > 0.4) {
            objects.push(new Particle(this.x, this.y, '#ff6600', 2.5 + Math.random() * 2, {
                x: -this.vx * 0.2 + (Math.random() - 0.5) * 0.5,
                y: -this.vy * 0.2 + (Math.random() - 0.5) * 0.5
            }, 0.5, 'fire'));
        }
        if (this.y >= this.targetY) { objects.push(new Explosion(this.x, this.y)); this.reset(); }
    }
    draw() {
        ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.angle);
        // Body
        const bg = ctx.createLinearGradient(0, -4, 0, 4);
        bg.addColorStop(0, '#555'); bg.addColorStop(0.5, '#1e1e1e'); bg.addColorStop(1, '#555');
        ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(-20, -4, 40, 8, 2); ctx.fill();
        // Warhead
        ctx.fillStyle = '#d32f2f'; ctx.beginPath();
        ctx.moveTo(20, -4); ctx.bezierCurveTo(34, -3, 34, 3, 20, 4); ctx.fill();
        // Fins
        ctx.fillStyle = '#0d0d0d';
        ctx.beginPath(); ctx.moveTo(-18,-4); ctx.lineTo(-26,-12); ctx.lineTo(-12,-4); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-18, 4); ctx.lineTo(-26, 12); ctx.lineTo(-12, 4); ctx.fill();
        // Engine glow
        const eg = ctx.createRadialGradient(-20, 0, 0, -20, 0, 8);
        eg.addColorStop(0, 'rgba(255,100,0,0.9)'); eg.addColorStop(1, 'transparent');
        ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(-20, 0, 8, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }
}

// --- Explosion (cinematic multi-layer) ---
class Explosion {
    constructor(x, y) {
        this.done = true;
        objects.push(new ExplosionFlash(x, y));
        objects.push(new Shockwave(x, y));
        // Fire burst
        for (let i = 0; i < 35; i++) {
            const a = Math.random() * Math.PI * 2, s = 1.5 + Math.random() * 8;
            objects.push(new Particle(x, y, '#fff', Math.random() * 9 + 3, { x: Math.cos(a)*s, y: Math.sin(a)*s }, 1 + Math.random() * 0.6, 'fire'));
        }
        // Billowy smoke — limited count for visibility
        for (let i = 0; i < 10; i++) {
            const a = Math.random() * Math.PI * 2, s = 0.3 + Math.random() * 1.2;
            objects.push(new Particle(x, y, 'rgba(55, 55, 55, 0.5)', Math.random() * 10 + 6, {
                x: Math.cos(a) * s, y: Math.sin(a) * s - 0.5
            }, 3 + Math.random() * 1.5, 'smoke'));
        }
    }
    update() { return false; }
    draw() {}
}

class ExplosionFlash {
    constructor(x, y) { this.x = x; this.y = y; this.life = 1; }
    update() { this.life -= 0.06; }
    draw() {
        ctx.save(); ctx.globalCompositeOperation = 'screen';
        const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, 90);
        g.addColorStop(0, `rgba(255,255,255,${this.life})`);
        g.addColorStop(0.3, `rgba(255,200,50,${this.life * 0.8})`);
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(this.x, this.y, 90, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }
}

class Shockwave {
    constructor(x, y) { this.x = x; this.y = y; this.radius = 0; this.life = 1; }
    update() { this.radius += 7; this.life -= 0.025; }
    draw() {
        ctx.save();
        ctx.strokeStyle = `rgba(255,255,255,${this.life * 0.25})`;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
    }
}



// --- Distant flash (subtle background warfare) ---
class DistantFlash {
    constructor() { this.reset(); }
    reset() {
        this.x = Math.random() * width; this.y = height * (0.25 + Math.random() * 0.45);
        this.life = 0; this.delay = Math.random() * 500 + 100;
    }
    update() {
        if (this.delay > 0) this.delay--;
        else if (this.life <= 0 && Math.random() < 0.004) this.life = 1;
        else if (this.life > 0) this.life -= 0.07;
    }
    draw() {
        if (this.life > 0) {
            ctx.save(); ctx.translate(this.x, this.y);
            ctx.globalAlpha = this.life * 0.25; ctx.fillStyle = '#ffcc80';
            ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }
    }
}

// Adjust object count based on screen size
function getConfig() {
    const mobile = width < 768;
    // Keep missile count at 1 on all devices — clean, deliberate impact
    // 2 Tanks always, moving towards each other
    return { tanks: 2, missiles: 1, jets: mobile ? 1 : 2, flashes: mobile ? 5 : 10 };
}

function initObjects() {
    objects = [];
    const cfg = getConfig();
    objects.push(new Tank(1)); // Left tank
    objects.push(new Tank(-1)); // Right tank
    for (let i = 0; i < cfg.missiles; i++) objects.push(new Missile());
    for (let i = 0; i < cfg.jets; i++) objects.push(new FighterJet());
    for (let i = 0; i < cfg.flashes; i++) objects.push(new DistantFlash());
}
initObjects();
window.addEventListener('resize', () => { resize(); initObjects(); });

function animate() {
    ctx.clearRect(0, 0, width, height);
    // Update everything
    for (let i = objects.length - 1; i >= 0; i--) objects[i].update();
    // Draw in layers: Nuclear → background → smoke → tanks → MimoLoot → jets → missiles → fire/flash
    const layers = [DistantFlash, Particle, Tank, MimoLoot, FighterJet, Missile, Tracer, MuzzleFlash, ExplosionFlash, Shockwave];
    for (const LayerClass of layers) {
        for (const obj of objects) { if (obj instanceof LayerClass) obj.draw(); }
    }
    objects = objects.filter(obj => {
        if (obj instanceof MimoLoot) return obj.active;
        if (obj.life !== undefined) return obj.life > 0;
        return true; // Keep tanks, jets, distant flashes, etc.
    });
    // Maintain counts
    const cfg = getConfig();
    if (objects.filter(o => o instanceof FighterJet).length < cfg.jets) objects.push(new FighterJet());
    if (objects.filter(o => o instanceof Missile).length < cfg.missiles) objects.push(new Missile());
    
    // Always keep one left and one right tank
    const tanks = objects.filter(o => o instanceof Tank);
    if (tanks.filter(t => t.side === 1).length === 0) objects.push(new Tank(1));
    if (tanks.filter(t => t.side === -1).length === 0) objects.push(new Tank(-1));
    
    requestAnimationFrame(animate);
}
animate();

// ============================================================
// GSAP
// ============================================================
function initGSAP() {
    gsap.registerPlugin(ScrollTrigger, TextPlugin);

    // Hero entrance
    gsap.from('.classified-tag', { opacity: 0, y: -20, duration: 1, delay: 0.3 });
    
    // === PART 1: Reveal WORLD WAR III ===
    const tl = gsap.timeline({ delay: 0.5 });
    
    // Smooth, intense reveal from center
    tl.to('#title-ww3', { clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)', duration: 2.0, ease: 'power3.inOut' }, 0);

    // === PART 2: MIMO Missiles Crash from random sky angles ===
    const dist = Math.max(window.innerWidth, window.innerHeight) / 2 + 300; // Spawn just off-screen

    // Missile 1 (Left) comes from top-left or mid-left
    const angleLeft = 15 + Math.random() * 35; // 15 to 50 degrees downwards
    const radLeft = angleLeft * (Math.PI / 180);
    const startX1 = -Math.cos(radLeft) * dist;
    const startY1 = -Math.sin(radLeft) * dist;

    // Missile 2 (Right) comes from top-right or mid-right
    const angleRight = 15 + Math.random() * 35; 
    const radRight = angleRight * (Math.PI / 180);
    const startX2 = Math.cos(radRight) * dist;
    const startY2 = -Math.sin(radRight) * dist;

    gsap.set('#missile-left', { x: startX1, y: startY1, rotation: angleLeft, opacity: 1, left: '50%', top: '50%', xPercent: -100, yPercent: -50, transformOrigin: 'right center' });
    gsap.set('#missile-right', { x: startX2, y: startY2, rotation: -angleRight, opacity: 1, left: '50%', top: '50%', xPercent: 0, yPercent: -50, transformOrigin: 'left center' });

    // Slowed down the missiles so the MIMO text is visible, ending perfectly at center
    tl.to('#missile-left', { x: 0, y: 0, duration: 2.2, ease: 'power1.in' }, 1.0);
    tl.to('#missile-right', { x: 0, y: 0, duration: 2.2, ease: 'power1.in' }, 1.0);

    // Crash Explosion (Triggers at 3.2s)
    tl.to(['#missile-left', '#missile-right'], { opacity: 0, duration: 0.05 }, 3.2);
    tl.to('#missile-explosion', { opacity: 1, scale: 3, duration: 0.2, ease: 'power2.out' }, 3.2);
    tl.to('#missile-explosion', { opacity: 0, scale: 5, duration: 0.6, ease: 'power2.out' }, 3.4);

    // Screen Shake
    tl.to('body', { y: "+=15", yoyo: true, repeat: 7, duration: 0.04 }, 3.2);

    // Reveal "BUILD OR BE REPLACED"
    tl.to('#title-build', { opacity: 1, scale: 1, duration: 0.6, ease: 'back.out(1.5)' }, 3.3);

    // Rest of UI elements fade in
    gsap.from('.hero-subtitle', { opacity: 0, y: 20, duration: 1 }, 4.0);
    gsap.from('.hero-actions', { opacity: 0, y: 20, duration: 1 }, 4.3);
    gsap.from('.hero-stats', { opacity: 0, y: 20, duration: 1 }, 4.6);
    gsap.from('.scroll-indicator', { opacity: 0, duration: 1 }, 5.0);

    // Section reveals
    gsap.utils.toArray('.section:not(#hero)').forEach(section => {
        gsap.from(section.querySelectorAll('.section-label, .section-title, .brief-text, .brief-visual, .benefit-card, .timeline-item, .rule-item, .contact-item, .registration-form, .footer-inner'), {
            opacity: 0, y: 50, duration: 1, stagger: 0.12,
            scrollTrigger: { trigger: section, start: 'top 82%', toggleActions: 'play none none reverse' }
        });
    });

    // 3D tilt on desktop cards
    if (!isTouch) {
        document.querySelectorAll('.benefit-card, .rule-item, .contact-item, .timeline-content').forEach(card => {
            card.addEventListener('mousemove', (e) => {
                const r = card.getBoundingClientRect();
                const x = (e.clientX - r.left) / r.width - 0.5;
                const y = (e.clientY - r.top) / r.height - 0.5;
                gsap.to(card, { rotateX: -y * 7, rotateY: x * 7, transformPerspective: 700, duration: 0.3, ease: 'power2.out' });
            });
            card.addEventListener('mouseleave', () => {
                gsap.to(card, { rotateX: 0, rotateY: 0, duration: 0.5, ease: 'elastic.out(1, 0.5)' });
            });
        });
    }
}


// ============================================================
// Countdown Timer
// ============================================================
function updateCountdown() {
    const dist = new Date('2026-10-24T00:00:00').getTime() - Date.now();
    if (dist > 0) {
        document.getElementById('days').textContent = Math.floor(dist / 864e5).toString().padStart(2,'0');
        document.getElementById('hours').textContent = Math.floor((dist % 864e5) / 36e5).toString().padStart(2,'0');
        document.getElementById('minutes').textContent = Math.floor((dist % 36e5) / 6e4).toString().padStart(2,'0');
        document.getElementById('seconds').textContent = Math.floor((dist % 6e4) / 1e3).toString().padStart(2,'0');
    }
}
setInterval(updateCountdown, 1000);
updateCountdown();

function scrollToSection(id) { document.getElementById(id).scrollIntoView({ behavior: 'smooth' }); }