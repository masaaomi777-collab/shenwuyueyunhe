// 城市类
class City {
    constructor(game, x, y) {
        this.game = game;
        this.x = x;
        this.y = y;
        this.radius = 60;
        this.maxHp = 2000;
        this.currentHp = this.maxHp;
        
        // 普攻系统配置
        this.attackConfig = {
            [ElementType.FLAME]: { damageMult: 1.0, speedMult: 1.0, ignite: false, pierce: 0, explosion: false, lastAttackTime: 0, cooldown: 1000 },
            [ElementType.ICE]: { freezeChance: 0, multishot: 1, critFrozen: 1.0, aura: false, hail: false, pierce: 0, lastAttackTime: 0, cooldown: 1200 },
            [ElementType.LIGHTNING]: { jumps: 3, overload: 0, critChance: 0, cloud: false, paralyze: false, lastAttackTime: 0, cooldown: 800 },
            [ElementType.WIND]: { pierce: 0, weaken: false, speedStacks: 0, gravity: false, shred: false, lastAttackTime: 0, cooldown: 700 },
            [ElementType.ROCK]: { stun: false, splash: false, shield: 0, earthquake: false, thorns: false, lastAttackTime: 0, cooldown: 1500 },
            [ElementType.SHADOW]: { curseDuration: 1.0, execute: 0, lifesteal: 0, plague: false, shadowMinion: false, lastAttackTime: 0, cooldown: 900 }
        };

        // 自动回血计时器
        this.lastRegenTime = 0;

        // 旋转相关属性
        this.direction = 'up';
        this.targetDirection = 'up';
        this.rotationAngle = 0;
        this.isRotating = false;
        this.rotationStartTime = 0;
        this.rotationDuration = 500; // 500ms 旋转时间
        
        // 初始化 UI
        this.updateCityHPBar();
    }

    // 寻找目标
    findTarget(range) {
        let closestMonster = null;
        let minDistance = range;

        for (const monster of this.game.monsters) {
            if (monster.isDead) continue;

            const distance = Utils.distance(this.x, this.y, monster.x, monster.y);
            if (distance < minDistance) {
                minDistance = distance;
                closestMonster = monster;
            }
        }
        return closestMonster;
    }
    
    // 更新城市血条显示
    updateCityHPBar() {
        const hpFill = document.getElementById('city-hp-fill');
        const hpValue = document.getElementById('city-hp-value');
            
        if (hpFill && hpValue) {
            const hpPercent = (this.currentHp / this.maxHp) * 100;
            hpFill.style.width = hpPercent + '%';
            hpValue.textContent = `${Math.floor(this.currentHp)}/${this.maxHp}`;
        }
    }
    
    // 自动攻击/回复逻辑
    autoAttack(currentTime) {
        // --- 主城自身回血属性 ---
        if (currentTime - this.lastRegenTime >= 1000) {
            this.heal(10);
            this.lastRegenTime = currentTime;
        }
        
        // --- 主城 6 种元素普攻 ---
        for (const elementType in this.attackConfig) {
            const config = this.attackConfig[elementType];
            const cooldown = config.cooldown / (config.speedMult || 1.0);
            
            if (currentTime - config.lastAttackTime >= cooldown) {
                const target = this.findTarget(300); // 基础射程 300
                if (target) {
                    config.lastAttackTime = currentTime;
                    this.game.executeCityAttack(elementType, target, config);
                }
            }
        }
        return []; // 确保返回数组，防止 game.js 中 attacks.forEach 报错
    }
    
    // 使用元素触发攻击（合成或主动释放）
    useElement(element) {
        // 元素合成或使用时，不再直接触发攻击，而是为对应的元素普攻提供能量
        // 具体的攻击逻辑由 autoAttack 处理
        console.log(`使用元素 ${element.type}，增加能量`);
        this.game.elementEnergy.addEnergy(element.type, element.getPower() * 0.5);
        
        // 只有满星元素使用时，才触发特殊的全屏技能
        if (element.isMaxStar()) {
            return {
                type: 'area',
                buildingType: element.type,
                damage: element.getPower() * 2,
                range: 9999 // 全屏
            };
        }
        
        return null;
    }
    
    // 受到伤害
    takeDamage(damage) {
        // 记录受击时间，触发背景减速
        this.game.lastAttackTime = performance.now();
        this.currentHp -= damage;
        if (this.currentHp <= 0) {
            this.currentHp = 0;
            this.game.gameOver(false);
        }
        this.updateCityHPBar();
    }

    // 治疗
    heal(amount) {
        this.currentHp = Math.min(this.maxHp, this.currentHp + amount);
        this.updateCityHPBar();
    }

    // 是否被摧毁
    isDestroyed() {
        return this.currentHp <= 0;
    }
    
    // 绘制城市
    draw(ctx) {
        ctx.save();
        
        // 城市光环
        const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.radius + 20);
        gradient.addColorStop(0, 'rgba(255, 215, 0, 0.3)');
        gradient.addColorStop(1, 'rgba(255, 215, 0, 0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius + 20, 0, Math.PI * 2);
        ctx.fill();
        
        // 城市主体
        ctx.fillStyle = '#5a5a5a';
        ctx.strokeStyle = '#ffd700';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        // 绘制城堡图标
        ctx.font = '48px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffd700';
        ctx.fillText('🏰', this.x, this.y);
        
        ctx.restore();
    }
    
    // 设置城市朝向
    setDirection(direction) {
        if (this.direction === direction) return; // 目标方向相同，不旋转
        
        // 如果正在旋转，更新目标方向
        if (this.isRotating) {
            this.targetDirection = direction;
            console.log('旋转中，目标方向设置为:', direction);
            return;
        }
        
        // 开始旋转动画
        this.startRotation(direction);
    }
    
    // 开始旋转
    startRotation(targetDirection) {
        const directionMap = {
            'up': 0,
            'right': Math.PI / 2,
            'down': Math.PI,
            'left': -Math.PI / 2
        };
        
        this.targetDirection = targetDirection;
        this.startAngle = this.rotationAngle;
        this.targetAngle = directionMap[targetDirection];
        
        // 计算最短旋转路径
        let angleDiff = this.targetAngle - this.startAngle;
        
        // 确保旋转角度在 -π 到 π 之间（最短路径）
        while (angleDiff > Math.PI) {
            angleDiff -= Math.PI * 2;
        }
        while (angleDiff < -Math.PI) {
            angleDiff += Math.PI * 2;
        }
        
        this.targetAngle = this.startAngle + angleDiff;
        this.isRotating = true;
        this.rotationStartTime = performance.now();
        
        console.log('开始旋转:', this.direction, '->', targetDirection);
        console.log('起始角度:', this.startAngle, '目标角度:', this.targetAngle, '角度差:', angleDiff);
    }
    
    // 更新旋转
    updateRotation(currentTime) {
        if (!this.isRotating) return;
        
        const elapsed = currentTime - this.rotationStartTime;
        const progress = Math.min(elapsed / this.rotationDuration, 1); // 0-1 的进度
        
        // 使用缓动函数（easeInOutSine）使旋转更平滑
        const easeProgress = -(Math.cos(progress * Math.PI) - 1) / 2;
        
        // 插值计算当前角度
        this.rotationAngle = this.startAngle + (this.targetAngle - this.startAngle) * easeProgress;
        
        console.log('旋转进度:', progress, '当前角度:', this.rotationAngle);
        
        // 旋转完成
        if (progress >= 1) {
            this.isRotating = false;
            this.rotationAngle = this.targetAngle;
            this.direction = this.targetDirection;
            this.game.cityDirection = this.targetDirection; // 同步到游戏
            
            console.log('旋转完成！最终方向:', this.direction);
            
            // 检查是否有下一个目标方向（连续转向）
            if (this.targetDirection && this.targetDirection !== this.direction) {
                this.startRotation(this.targetDirection);
            }
        }
    }
}
