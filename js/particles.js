class ParticleAnimation {
    constructor(canvas) {
        this.canvas = canvas;
        if (!canvas) return;
        this.ctx = canvas.getContext('2d');
        if (!this.ctx) return;
        this.particles = [];
        this.mouse = { x: null, y: null, radius: 150 };
        this.colors = ['#8b5cf6', '#06b6d4', '#f59e0b'];
        this.animating = false;
        
        this.resize();
        this.init();
        this.bindEvents();
    }

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    init() {
        const particleCount = Math.min(80, Math.floor(window.innerWidth / 15));
        for (let i = 0; i < particleCount; i++) {
            this.particles.push(this.createParticle());
        }
    }

    createParticle() {
        return {
            x: Math.random() * this.canvas.width,
            y: Math.random() * this.canvas.height,
            size: Math.random() * 3 + 1,
            speedX: (Math.random() - 0.5) * 0.5,
            speedY: (Math.random() - 0.5) * 0.5,
            color: this.colors[Math.floor(Math.random() * this.colors.length)],
            opacity: Math.random() * 0.5 + 0.2,
            pulse: Math.random() * Math.PI * 2
        };
    }

    bindEvents() {
        window.addEventListener('resize', () => {
            this.resize();
            this.particles = [];
            this.init();
        });

        this.canvas.addEventListener('mousemove', (e) => {
            this.mouse.x = e.clientX;
            this.mouse.y = e.clientY;
        });

        this.canvas.addEventListener('mouseleave', () => {
            this.mouse.x = null;
            this.mouse.y = null;
        });
    }

    update() {
        this.particles.forEach(particle => {
            particle.x += particle.speedX;
            particle.y += particle.speedY;
            particle.pulse += 0.02;

            if (particle.x < 0) particle.x = this.canvas.width;
            if (particle.x > this.canvas.width) particle.x = 0;
            if (particle.y < 0) particle.y = this.canvas.height;
            if (particle.y > this.canvas.height) particle.y = 0;

            if (this.mouse.x !== null) {
                const dx = this.mouse.x - particle.x;
                const dy = this.mouse.y - particle.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                
                if (dist < this.mouse.radius) {
                    const force = (this.mouse.radius - dist) / this.mouse.radius;
                    particle.x -= dx * force * 0.02;
                    particle.y -= dy * force * 0.02;
                }
            }
        });
    }

    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        this.particles.forEach((particle, i) => {
            const pulseOpacity = particle.opacity * (0.7 + Math.sin(particle.pulse) * 0.3);
            
            this.ctx.beginPath();
            this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
            this.ctx.fillStyle = particle.color;
            this.ctx.globalAlpha = pulseOpacity;
            this.ctx.fill();
            this.ctx.globalAlpha = 1;

            this.particles.forEach((particle2, j) => {
                if (i === j) return;
                const dx = particle.x - particle2.x;
                const dy = particle.y - particle2.y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (dist < 120) {
                    this.ctx.beginPath();
                    this.ctx.moveTo(particle.x, particle.y);
                    this.ctx.lineTo(particle2.x, particle2.y);
                    this.ctx.strokeStyle = particle.color;
                    this.ctx.globalAlpha = (1 - dist / 120) * 0.15;
                    this.ctx.lineWidth = 0.5;
                    this.ctx.stroke();
                    this.ctx.globalAlpha = 1;
                }
            });
        });
    }

    animate() {
        this.update();
        this.draw();
        requestAnimationFrame(() => this.animate());
    }

    start() {
        if (!this.animating) {
            this.animating = true;
            this.animate();
        }
    }
}

class ConfettiEffect {
    constructor() {
        this.canvas = document.createElement('canvas');
        this.ctx = this.canvas.getContext('2d');
        this.particles = [];
        this.animating = false;
        
        this.canvas.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
            z-index: 9999;
        `;
        
        document.body.appendChild(this.canvas);
        this.resize();
        
        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    createParticle(x, y) {
        const colors = ['#8b5cf6', '#06b6d4', '#f59e0b', '#10b981', '#ec4899', '#a855f7'];
        const shapes = ['square', 'circle'];
        
        return {
            x: x || Math.random() * this.canvas.width,
            y: y || Math.random() * this.canvas.height * 0.5,
            size: Math.random() * 10 + 5,
            color: colors[Math.floor(Math.random() * colors.length)],
            shape: shapes[Math.floor(Math.random() * shapes.length)],
            speedX: (Math.random() - 0.5) * 8,
            speedY: Math.random() * 3 + 2,
            gravity: 0.1,
            rotation: Math.random() * 360,
            rotationSpeed: (Math.random() - 0.5) * 10,
            opacity: 1,
            fadeSpeed: Math.random() * 0.02 + 0.01
        };
    }

    burst(x, y, count = 50) {
        for (let i = 0; i < count; i++) {
            const particle = this.createParticle(x, y);
            particle.speedX = (Math.random() - 0.5) * 15;
            particle.speedY = (Math.random() - 0.5) * 15 - 5;
            this.particles.push(particle);
        }
        
        if (!this.animating) {
            this.animating = true;
            this.animate();
        }
    }

    rain(count = 30) {
        for (let i = 0; i < count; i++) {
            const particle = this.createParticle();
            this.particles.push(particle);
        }
        
        if (!this.animating) {
            this.animating = true;
            this.animate();
        }
    }

    update() {
        this.particles = this.particles.filter(particle => {
            particle.x += particle.speedX;
            particle.y += particle.speedY;
            particle.speedY += particle.gravity;
            particle.rotation += particle.rotationSpeed;
            particle.opacity -= particle.fadeSpeed;
            
            return particle.opacity > 0 && particle.y < this.canvas.height;
        });

        if (this.particles.length === 0) {
            this.animating = false;
        }
    }

    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        this.particles.forEach(particle => {
            this.ctx.save();
            this.ctx.translate(particle.x, particle.y);
            this.ctx.rotate(particle.rotation * Math.PI / 180);
            this.ctx.globalAlpha = particle.opacity;
            this.ctx.fillStyle = particle.color;
            
            if (particle.shape === 'circle') {
                this.ctx.beginPath();
                this.ctx.arc(0, 0, particle.size / 2, 0, Math.PI * 2);
                this.ctx.fill();
            } else {
                this.ctx.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size);
            }
            
            this.ctx.restore();
        });
    }

    animate() {
        this.update();
        this.draw();
        
        if (this.animating) {
            requestAnimationFrame(() => this.animate());
        }
    }
}

const particleCanvas = document.getElementById('particles');
const particleAnim = particleCanvas ? new ParticleAnimation(particleCanvas) : null;
if (particleAnim) {
    particleAnim.start();
}

const confetti = new ConfettiEffect();

function showConfetti(x, y) {
    confetti.burst(x, y, 80);
}

function showConfettiRain() {
    confetti.rain(100);
}
