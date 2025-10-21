// Game Configuration
const config = {
    canvas: {
        width: 800,
        height: 600
    },
    player: {
        width: 40,
        height: 40,
        speed: 5,
        speedBoostMultiplier: 1.8
    },
    asteroid: {
        minSize: 25,
        maxSize: 50,
        minSpeed: 2,
        maxSpeed: 5,
        spawnRate: 60 // frames between spawns
    },
    powerUp: {
        size: 30,
        speed: 3,
        spawnChance: 0.15 // 15% chance when asteroid spawns
    }
};

// Game State
const game = {
    canvas: null,
    ctx: null,
    player: null,
    asteroids: [],
    powerUps: [],
    particles: [],
    score: 0,
    highScore: 0,
    lives: 3,
    gameOver: false,
    paused: false,
    frameCount: 0,
    difficulty: 1,
    keys: {},
    shield: false,
    shieldTimer: 0,
    speedBoost: false,
    speedBoostTimer: 0
};

// Player Class
class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = config.player.width;
        this.height = config.player.height;
        this.speed = config.player.speed;
    }

    update() {
        const speed = game.speedBoost ? this.speed * config.player.speedBoostMultiplier : this.speed;

        if (game.keys['ArrowLeft'] || game.keys['a']) {
            this.x = Math.max(0, this.x - speed);
        }
        if (game.keys['ArrowRight'] || game.keys['d']) {
            this.x = Math.min(config.canvas.width - this.width, this.x + speed);
        }
        if (game.keys['ArrowUp'] || game.keys['w']) {
            this.y = Math.max(0, this.y - speed);
        }
        if (game.keys['ArrowDown'] || game.keys['s']) {
            this.y = Math.min(config.canvas.height - this.height, this.y + speed);
        }
    }

    draw(ctx) {
        // Draw shield if active
        if (game.shield) {
            ctx.beginPath();
            ctx.arc(this.x + this.width / 2, this.y + this.height / 2, this.width, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(0, 200, 255, ${0.3 + Math.sin(game.frameCount * 0.1) * 0.2})`;
            ctx.lineWidth = 3;
            ctx.stroke();
        }

        // Draw speed boost effect
        if (game.speedBoost) {
            ctx.save();
            ctx.globalAlpha = 0.5;
            for (let i = 0; i < 3; i++) {
                ctx.fillStyle = `hsl(${60 + i * 10}, 100%, 50%)`;
                ctx.fillRect(this.x - i * 5, this.y, this.width, this.height);
            }
            ctx.restore();
        }

        // Draw spaceship
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);

        // Ship body
        ctx.fillStyle = '#00ffff';
        ctx.beginPath();
        ctx.moveTo(0, -this.height / 2);
        ctx.lineTo(-this.width / 2, this.height / 2);
        ctx.lineTo(0, this.height / 3);
        ctx.lineTo(this.width / 2, this.height / 2);
        ctx.closePath();
        ctx.fill();

        // Ship highlights
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();

        // Engine glow
        ctx.fillStyle = `rgba(255, 100, 0, ${0.7 + Math.sin(game.frameCount * 0.3) * 0.3})`;
        ctx.beginPath();
        ctx.arc(-7, this.height / 3, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(7, this.height / 3, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}

// Asteroid Class
class Asteroid {
    constructor() {
        this.size = Math.random() * (config.asteroid.maxSize - config.asteroid.minSize) + config.asteroid.minSize;
        this.x = Math.random() * (config.canvas.width - this.size);
        this.y = -this.size;
        this.speed = (Math.random() * (config.asteroid.maxSpeed - config.asteroid.minSpeed) + config.asteroid.minSpeed) * game.difficulty;
        this.rotation = Math.random() * Math.PI * 2;
        this.rotationSpeed = (Math.random() - 0.5) * 0.1;
        this.color = ['#8B4513', '#A0522D', '#CD853F'][Math.floor(Math.random() * 3)];
    }

    update() {
        this.y += this.speed;
        this.rotation += this.rotationSpeed;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x + this.size / 2, this.y + this.size / 2);
        ctx.rotate(this.rotation);

        // Draw irregular asteroid
        ctx.fillStyle = this.color;
        ctx.beginPath();
        const points = 8;
        for (let i = 0; i < points; i++) {
            const angle = (Math.PI * 2 / points) * i;
            const radius = this.size / 2 * (0.8 + Math.random() * 0.4);
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();

        // Add some detail
        ctx.strokeStyle = '#654321';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.restore();
    }

    isOffScreen() {
        return this.y > config.canvas.height;
    }
}

// PowerUp Class
class PowerUp {
    constructor(type) {
        this.type = type || this.randomType();
        this.size = config.powerUp.size;
        this.x = Math.random() * (config.canvas.width - this.size);
        this.y = -this.size;
        this.speed = config.powerUp.speed;
        this.pulse = 0;
    }

    randomType() {
        const types = ['shield', 'speed', 'life'];
        return types[Math.floor(Math.random() * types.length)];
    }

    update() {
        this.y += this.speed;
        this.pulse += 0.1;
    }

    draw(ctx) {
        const pulseSize = this.size + Math.sin(this.pulse) * 5;

        ctx.save();
        ctx.translate(this.x + this.size / 2, this.y + this.size / 2);

        // Glow effect
        ctx.globalAlpha = 0.3;
        ctx.fillStyle = this.getColor();
        ctx.beginPath();
        ctx.arc(0, 0, pulseSize * 0.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 1;

        // Draw power-up icon
        if (this.type === 'shield') {
            ctx.fillStyle = '#00aaff';
            ctx.strokeStyle = '#00ffff';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, this.size / 3, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        } else if (this.type === 'speed') {
            ctx.fillStyle = '#ffff00';
            ctx.beginPath();
            for (let i = 0; i < 5; i++) {
                const angle = (Math.PI * 2 / 5) * i - Math.PI / 2;
                const outerRadius = i % 2 === 0 ? this.size / 2.5 : this.size / 5;
                const x = Math.cos(angle) * outerRadius;
                const y = Math.sin(angle) * outerRadius;
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.fill();
        } else if (this.type === 'life') {
            ctx.fillStyle = '#00ff00';
            ctx.beginPath();
            const size = this.size / 3;
            ctx.moveTo(0, size);
            ctx.bezierCurveTo(-size * 1.5, -size * 0.5, -size * 0.5, -size * 1.5, 0, -size * 0.3);
            ctx.bezierCurveTo(size * 0.5, -size * 1.5, size * 1.5, -size * 0.5, 0, size);
            ctx.fill();
        }

        ctx.restore();
    }

    getColor() {
        switch(this.type) {
            case 'shield': return '#00aaff';
            case 'speed': return '#ffff00';
            case 'life': return '#00ff00';
            default: return '#ffffff';
        }
    }

    isOffScreen() {
        return this.y > config.canvas.height;
    }
}

// Particle Class
class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 5;
        this.vy = (Math.random() - 0.5) * 5;
        this.life = 60;
        this.maxLife = 60;
        this.size = Math.random() * 5 + 2;
        this.color = color || '#ff6600';
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.life--;
        this.vy += 0.1; // gravity
    }

    draw(ctx) {
        const alpha = this.life / this.maxLife;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
    }

    isDead() {
        return this.life <= 0;
    }
}

// Collision Detection
function checkCollision(rect1, rect2) {
    return rect1.x < rect2.x + rect2.size &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.size &&
           rect1.y + rect1.height > rect2.y;
}

// Create Explosion Effect
function createExplosion(x, y, color) {
    for (let i = 0; i < 20; i++) {
        game.particles.push(new Particle(x, y, color));
    }
}

// Update Game State
function update() {
    if (game.gameOver || game.paused) return;

    game.frameCount++;

    // Update difficulty
    if (game.frameCount % 600 === 0) {
        game.difficulty = Math.min(game.difficulty + 0.1, 3);
    }

    // Update player
    game.player.update();

    // Update shield timer
    if (game.shield) {
        game.shieldTimer--;
        if (game.shieldTimer <= 0) {
            game.shield = false;
        }
    }

    // Update speed boost timer
    if (game.speedBoost) {
        game.speedBoostTimer--;
        if (game.speedBoostTimer <= 0) {
            game.speedBoost = false;
        }
    }

    // Spawn asteroids
    const spawnRate = Math.max(30, config.asteroid.spawnRate - Math.floor(game.score / 100));
    if (game.frameCount % spawnRate === 0) {
        game.asteroids.push(new Asteroid());

        // Maybe spawn power-up
        if (Math.random() < config.powerUp.spawnChance) {
            game.powerUps.push(new PowerUp());
        }
    }

    // Update asteroids
    game.asteroids = game.asteroids.filter(asteroid => {
        asteroid.update();

        // Check collision with player
        if (checkCollision(game.player, asteroid)) {
            if (game.shield) {
                // Shield absorbs hit
                game.shield = false;
                createExplosion(asteroid.x, asteroid.y, '#00aaff');
                return false;
            } else {
                // Player takes damage
                game.lives--;
                updateLives();
                createExplosion(game.player.x + game.player.width / 2,
                              game.player.y + game.player.height / 2, '#ff0000');

                if (game.lives <= 0) {
                    endGame();
                }
                return false;
            }
        }

        // Remove if off screen (award points)
        if (asteroid.isOffScreen()) {
            game.score += 10;
            updateScore();
            return false;
        }

        return true;
    });

    // Update power-ups
    game.powerUps = game.powerUps.filter(powerUp => {
        powerUp.update();

        // Check collision with player
        if (checkCollision(game.player, powerUp)) {
            activatePowerUp(powerUp.type);
            createExplosion(powerUp.x, powerUp.y, powerUp.getColor());
            return false;
        }

        return !powerUp.isOffScreen();
    });

    // Update particles
    game.particles = game.particles.filter(particle => {
        particle.update();
        return !particle.isDead();
    });

    // Add background stars
    if (game.frameCount % 5 === 0) {
        game.particles.push(new Particle(
            Math.random() * config.canvas.width,
            -5,
            '#ffffff'
        ));
    }
}

// Activate Power-Up
function activatePowerUp(type) {
    switch(type) {
        case 'shield':
            game.shield = true;
            game.shieldTimer = 300; // 5 seconds
            break;
        case 'speed':
            game.speedBoost = true;
            game.speedBoostTimer = 180; // 3 seconds
            break;
        case 'life':
            if (game.lives < 5) {
                game.lives++;
                updateLives();
            }
            game.score += 50;
            updateScore();
            break;
    }
}

// Draw Game
function draw() {
    const ctx = game.ctx;

    // Clear canvas
    ctx.fillStyle = '#000011';
    ctx.fillRect(0, 0, config.canvas.width, config.canvas.height);

    // Draw particles (stars and effects)
    game.particles.forEach(particle => particle.draw(ctx));

    // Draw power-ups
    game.powerUps.forEach(powerUp => powerUp.draw(ctx));

    // Draw asteroids
    game.asteroids.forEach(asteroid => asteroid.draw(ctx));

    // Draw player
    game.player.draw(ctx);

    // Draw pause indicator
    if (game.paused) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(0, 0, config.canvas.width, config.canvas.height);
        ctx.fillStyle = '#00ffff';
        ctx.font = 'bold 48px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED', config.canvas.width / 2, config.canvas.height / 2);
    }
}

// Game Loop
function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

// Update UI
function updateScore() {
    document.getElementById('score').textContent = game.score;
    if (game.score > game.highScore) {
        game.highScore = game.score;
        document.getElementById('highScore').textContent = game.highScore;
        localStorage.setItem('spaceHighScore', game.highScore);
    }
}

function updateLives() {
    const hearts = '❤️'.repeat(Math.max(0, game.lives));
    document.getElementById('lives').textContent = hearts || '💀';
}

// Start Game
function startGame() {
    // Hide start screen
    document.getElementById('startScreen').classList.add('hidden');

    // Reset game state
    game.player = new Player(config.canvas.width / 2 - config.player.width / 2,
                            config.canvas.height - 100);
    game.asteroids = [];
    game.powerUps = [];
    game.particles = [];
    game.score = 0;
    game.lives = 3;
    game.gameOver = false;
    game.paused = false;
    game.frameCount = 0;
    game.difficulty = 1;
    game.shield = false;
    game.speedBoost = false;

    updateScore();
    updateLives();
}

// End Game
function endGame() {
    game.gameOver = true;
    document.getElementById('finalScore').textContent = game.score;
    document.getElementById('gameOverScreen').classList.remove('hidden');
}

// Initialize
function init() {
    game.canvas = document.getElementById('gameCanvas');
    game.ctx = game.canvas.getContext('2d');
    game.canvas.width = config.canvas.width;
    game.canvas.height = config.canvas.height;

    // Load high score
    const savedHighScore = localStorage.getItem('spaceHighScore');
    if (savedHighScore) {
        game.highScore = parseInt(savedHighScore);
        document.getElementById('highScore').textContent = game.highScore;
    }

    // Event listeners
    document.addEventListener('keydown', (e) => {
        game.keys[e.key] = true;

        // Pause
        if (e.key === 'p' || e.key === 'P') {
            if (!game.gameOver && game.player) {
                game.paused = !game.paused;
            }
        }

        // Prevent scrolling with arrow keys
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
            e.preventDefault();
        }
    });

    document.addEventListener('keyup', (e) => {
        game.keys[e.key] = false;
    });

    document.getElementById('startBtn').addEventListener('click', startGame);
    document.getElementById('restartBtn').addEventListener('click', () => {
        document.getElementById('gameOverScreen').classList.add('hidden');
        startGame();
    });

    // Start game loop
    gameLoop();
}

// Start when page loads
window.addEventListener('load', init);
