import { gameState } from './gameState.js';

export class ScoreDisplay {
    constructor() {
        this.scoreElement = null;
        this.statsElement = null;
        this.highScoreElement = null;
        this.animationQueue = [];
        this.lastUpdateTime = Date.now();
    }

    init(elements) {
        this.scoreElement = elements.scoreElement;
        this.statsElement = elements.statsElement;
        this.highScoreElement = elements.highScoreElement;
    }

    updateScore(newScore) {
        const scoreDiff = newScore - gameState.statistics.lastScore;
        
        if (scoreDiff > 0) {
            // Add score animation for significant gains
            if (scoreDiff >= 10) {
                this.addScoreAnimation(scoreDiff);
            }
            
            // Update high score if needed
            if (newScore > gameState.statistics.highScore) {
                gameState.statistics.highScore = newScore;
                localStorage.setItem('gameHighScore', newScore.toString());
                this.showHighScoreAnimation();
            }
        }
        
        gameState.statistics.lastScore = newScore;
        this.animateScoreChange(newScore);
    }

    addScoreAnimation(points) {
        gameState.statistics.scoreAnimations.push({
            points: points,
            opacity: 1.0,
            y: 0,
            timestamp: Date.now()
        });
    }

    animateScoreChange(targetScore) {
        const currentDisplayScore = gameState.displayScore || 0;
        const diff = targetScore - currentDisplayScore;
        
        if (Math.abs(diff) > 0.1) {
            gameState.displayScore += diff * 0.15; // Smooth animation
        } else {
            gameState.displayScore = targetScore;
        }
    }

    showHighScoreAnimation() {
        if (this.highScoreElement) {
            this.highScoreElement.classList.add('high-score-pulse');
            setTimeout(() => {
                this.highScoreElement.classList.remove('high-score-pulse');
            }, 1000);
        }
    }

    updateStatistics() {
        const currentTime = Date.now();
        const gameTime = Math.floor((currentTime - gameState.statistics.gameStartTime) / 1000);
        const minutes = Math.floor(gameTime / 60);
        const seconds = gameTime % 60;
        
        if (this.statsElement) {
            this.statsElement.innerHTML = `
                <div class="stat-item">
                    <span class="stat-label">Cells Eaten:</span>
                    <span class="stat-value">${gameState.statistics.cellsEaten}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Splits:</span>
                    <span class="stat-value">${gameState.statistics.splitsPerformed}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Time:</span>
                    <span class="stat-value">${minutes}:${seconds.toString().padStart(2, '0')}</span>
                </div>
            `;
        }
    }

    render(ctx) {
        // Update main score display
        if (this.scoreElement) {
            const displayScore = Math.floor(gameState.displayScore);
            const highScore = gameState.statistics.highScore;
            
            let scoreText = `Score: ${displayScore}`;
            if (highScore > 0) {
                scoreText += ` (Best: ${highScore})`;
            }
            
            this.scoreElement.textContent = scoreText;
            
            // Add visual indicator for high score
            if (displayScore >= highScore && highScore > 0) {
                this.scoreElement.classList.add('high-score-active');
            } else {
                this.scoreElement.classList.remove('high-score-active');
            }
        }

        // Render floating score animations
        this.renderScoreAnimations(ctx);
        
        // Update statistics display
        this.updateStatistics();
    }

    renderScoreAnimations(ctx) {
        const currentTime = Date.now();
        
        gameState.statistics.scoreAnimations = gameState.statistics.scoreAnimations.filter(animation => {
            const age = currentTime - animation.timestamp;
            const maxAge = 2000; // 2 seconds
            
            if (age > maxAge) return false;
            
            // Update animation properties
            animation.opacity = 1 - (age / maxAge);
            animation.y = -(age / 10); // Float upward
            
            // Render the floating score
            ctx.save();
            ctx.globalAlpha = animation.opacity;
            ctx.font = 'bold 24px Arial';
            ctx.fillStyle = '#4CAF50';
            ctx.strokeStyle = 'white';
            ctx.lineWidth = 2;
            ctx.textAlign = 'center';
            
            const x = ctx.canvas.width / 2;
            const y = 100 + animation.y;
            
            ctx.strokeText(`+${animation.points}`, x, y);
            ctx.fillText(`+${animation.points}`, x, y);
            ctx.restore();
            
            return true;
        });
    }

    incrementCellsEaten() {
        gameState.statistics.cellsEaten++;
    }

    incrementSplits() {
        gameState.statistics.splitsPerformed++;
    }

    reset() {
        gameState.statistics.cellsEaten = 0;
        gameState.statistics.splitsPerformed = 0;
        gameState.statistics.gameStartTime = Date.now();
        gameState.statistics.lastScore = 0;
        gameState.statistics.scoreAnimations = [];
        gameState.displayScore = gameState.playerCells.reduce((sum, cell) => sum + cell.score, 0);
    }
}

export const scoreDisplay = new ScoreDisplay();
