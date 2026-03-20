// 怪物类
class Monster {
    constructor(game, x, y, type) {
        this.game = game;
        this.x = x;
        this.y = y;
        this.type = type; // 'melee' 或 'ranged'
        this.isRanged = type === 'ranged';
        
        // 基础属性
        this.baseMaxHp = this.isRanged ? 30 : 50;
        this.baseSpeed = this.isRanged ? 0.8 : 0.5;
        this.baseDamage = this.isRanged ? 8 : 15;
        
        // 根据战斗时间计算倍率
        this.updateAttributeMultiplier();
        
        // 应用倍率后的实际属性
        this.maxHp = Math.floor(this.baseMaxHp * this.attributeMultiplier);
        this.hp = this.maxHp;
        this.speed = this.baseSpeed * this.attributeMultiplier;
        this.damage = Math.floor(this.baseDamage * this.attributeMultiplier);
        this.range = this.isRanged ? 150 : 50;
        this.attackCooldown = this.isRanged ? 2000 : 1500;
        this.lastAttackTime = 0;
        
        // 视觉属性
        this.radius = 12;
        this.color = this.isRanged ? '#ff6b6b' : '#e74c3c';
        this.angle = 0;
        
        // 状态
        this.isDead = false;
        this.target = game.city;
        this.debuffs = {}; // 存储当前生效的减速、冻结、麻痹、印记等
    }
    
    // 应用负面状态
    applyDebuff(type, duration) {
        this.debuffs[type] = performance.now() + duration;
        
        // 显示状态文字
        const debuffIcons = {
            frozen: '❄️ 冻结',
            paralyzed: '⚡ 麻痹',
            marked: '🌑 印记',
            slowed: '💨 减速'
        };
        if (debuffIcons[type]) {
            Utils.createParticle(this.x, this.y - 30, debuffIcons[type], '#fff');
        }
    }
    
    // 检查并更新负面状态
    updateDebuffs(currentTime) {
        for (const type in this.debuffs) {
            if (currentTime > this.debuffs[type]) {
                delete this.debuffs[type];
            }
        }
    }
    
    // 获取当前实际移动速度（考虑减速/冻结）
    getActualSpeed() {
        if (this.debuffs.frozen) return 0; // 冻结：速度为 0
        if (this.debuffs.paralyzed) return 0; // 麻痹：速度为 0
        
        let multiplier = 1;
        if (this.debuffs.slowed) multiplier *= 0.5; // 减速：速度减半
        
        return this.speed * multiplier;
    }
    
    // 更新属性倍率（每 30 秒 +0.3）
    updateAttributeMultiplier() {
        // 计算已流逝的战斗时间（秒）
        const elapsedSeconds = (this.game.totalGameTime - this.game.gameTime) / 1000;
        
        // 每 30 秒增加 0.3 倍率
        const multiplierIncrease = Math.floor(elapsedSeconds / 30) * 0.2;
        
        // 初始倍率为 1
        this.attributeMultiplier = 0.5 + multiplierIncrease;
    }
    
    // 更新
    update(deltaTime, currentTime = performance.now()) {
        if (this.isDead) return;
        
        // 更新并检查负面状态
        this.updateDebuffs(currentTime);
        
        // 更新属性倍率（随时间递增）
        this.updateAttributeMultiplier();
        // 重新计算实际属性
        this.maxHp = Math.floor(this.baseMaxHp * this.attributeMultiplier);
        this.speed = this.baseSpeed * this.attributeMultiplier;
        this.damage = Math.floor(this.baseDamage * this.attributeMultiplier);
        
        const dx = this.target.x - this.x;
        const dy = this.target.y - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        // 计算朝向
        this.angle = Math.atan2(dy, dx);
        
        // 获取实际移动速度
        const actualSpeed = this.getActualSpeed();
        
        // 判断是否在攻击范围内（若被冻结/麻痹则不能攻击）
        const inRange = dist <= this.range + this.target.radius;
        const canAttack = !this.debuffs.frozen && !this.debuffs.paralyzed;
        
        if (inRange && canAttack) {
            // 在范围内，尝试攻击
            if (currentTime - this.lastAttackTime >= this.attackCooldown) {
                this.attack();
                this.lastAttackTime = currentTime;
            }
        } else if (!inRange && actualSpeed > 0) {
            // 不在范围内，且可以移动，移动靠近
            const moveX = (dx / dist) * actualSpeed;
            const moveY = (dy / dist) * actualSpeed;
            this.x += moveX;
            this.y += moveY;
        }
    }
    
    // 攻击城市
    attack() {
        const destroyed = this.game.city.takeDamage(this.damage);
        
        // 显示伤害数字
        Utils.createParticle(
            this.x,
            this.y - 20,
            `-${this.damage}`,
            '#ff4757'
        );
        
        if (destroyed) {
            this.game.gameOver(false);
        }
    }
    
    // 受到伤害
    takeDamage(damage) {
        // 印记加深伤害（1.5 倍）
        let actualDamage = damage;
        if (this.debuffs.marked) {
            actualDamage *= 1.5;
        }
        
        this.hp -= actualDamage;
        
        // 显示伤害
        Utils.createParticle(
            this.x,
            this.y - 20,
            `-${Math.floor(actualDamage)}`,
            this.debuffs.marked ? '#ff00ff' : '#ffd700'
        );
        
        if (this.hp <= 0) {
            this.die();
            return true;
        }
        return false;
    }
    
    // 死亡
    die() {
        this.isDead = true;
        
        // 检查是否是 Boss
        if (this.isBoss) {
            this.game.onBossKilled();
        } else if (this.isElite) {
            // 精英怪：计入杀敌数 + 触发精英击杀事件
            this.game.onMonsterKilled(this);
            this.game.onEliteKilled(this.eliteName);
        } else {
            // 普通怪物：正常计入杀敌数
            this.game.onMonsterKilled(this);
        }
    }
    
    // 绘制
    draw(ctx) {
        if (this.isDead) return;
        
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        
        // 绘制身体
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        ctx.fill();
        
        // Boss 特殊效果
        if (this.isBoss) {
            // Boss 光环
            const gradient = ctx.createRadialGradient(0, 0, this.radius, 0, 0, this.radius * 1.5);
            gradient.addColorStop(0, 'rgba(255, 0, 0, 0.3)');
            gradient.addColorStop(1, 'rgba(255, 0, 0, 0)');
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(0, 0, this.radius * 1.5, 0, Math.PI * 2);
            ctx.fill();
            
            // Boss 名字
            ctx.fillStyle = '#ff0000';
            ctx.font = 'bold 16px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('👹 BOSS', 0, -this.radius - 15);
        }
        
        // 精英怪特殊效果
        if (this.isElite) {
            // 精英光环
            const gradient = ctx.createRadialGradient(0, 0, this.radius, 0, 0, this.radius * 1.3);
            gradient.addColorStop(0, 'rgba(255, 140, 0, 0.3)');
            gradient.addColorStop(1, 'rgba(255, 140, 0, 0)');
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(0, 0, this.radius * 1.3, 0, Math.PI * 2);
            ctx.fill();
            
            // 精英名字
            ctx.fillStyle = '#ff8c00';
            ctx.font = 'bold 14px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(`💪 ${this.eliteName}`, 0, -this.radius - 15);
        }
        
        // 绘制眼睛
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(-5, -3, 3, 0, Math.PI * 2);
        ctx.arc(-5, 3, 3, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(-4, -3, 1.5, 0, Math.PI * 2);
        ctx.arc(-4, 3, 1.5, 0, Math.PI * 2);
        ctx.fill();
        
        // 绘制武器标识
        if (this.isRanged) {
            // 远程怪物 - 弓
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(8, -5);
            ctx.lineTo(8, 5);
            ctx.stroke();
        } else {
            // 近战怪物 - 剑
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(8, 0);
            ctx.lineTo(15, 0);
            ctx.stroke();
        }
        
        ctx.restore();
        
        // 绘制血条
        const hpPercent = this.hp / this.maxHp;
        const barWidth = this.radius * 2;
        const barHeight = 3;
        
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(this.x - barWidth / 2, this.y - this.radius - 8, barWidth, barHeight);
        
        ctx.fillStyle = hpPercent > 0.3 ? '#4ecdc4' : '#ff6b6b';
        ctx.fillRect(this.x - barWidth / 2, this.y - this.radius - 8, barWidth * hpPercent, barHeight);
        
        // Boss 额外显示大血条
        if (this.isBoss) {
            const bossBarWidth = 200;
            const bossBarHeight = 8;
            const bossBarX = this.game.canvas.width / 2 - bossBarWidth / 2;
            const bossBarY = 50;
            
            // 背景
            ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
            ctx.fillRect(bossBarX, bossBarY, bossBarWidth, bossBarHeight);
            
            // 血量
            ctx.fillStyle = hpPercent > 0.5 ? '#ff4444' : hpPercent > 0.25 ? '#ff8800' : '#ff0000';
            ctx.fillRect(bossBarX, bossBarY, bossBarWidth * hpPercent, bossBarHeight);
            
            // 边框
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.strokeRect(bossBarX, bossBarY, bossBarWidth, bossBarHeight);
            
            // 血量文字
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 14px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(`BOSS HP: ${Math.ceil(this.hp)}/${this.maxHp}`, bossBarX + bossBarWidth / 2, bossBarY + bossBarHeight / 2 + 5);
        }
        
        // 精英怪额外显示血条
        if (this.isElite) {
            const eliteBarWidth = 180;
            const eliteBarHeight = 6;
            const eliteBarX = this.game.canvas.width / 2 - eliteBarWidth / 2;
            let eliteBarY = 70; // 默认在 BOSS 血条下方
            
            // 如果有 BOSS，则在 BOSS 血条下方
            if (this.game.bossSpawned && !this.game.bossKilled) {
                eliteBarY = 70;
            } else {
                eliteBarY = 50; // 没有 BOSS 时上移
            }
            
            // 背景
            ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
            ctx.fillRect(eliteBarX, eliteBarY, eliteBarWidth, eliteBarHeight);
            
            // 血量
            ctx.fillStyle = hpPercent > 0.5 ? '#ffa500' : hpPercent > 0.25 ? '#ff8c00' : '#ff6347';
            ctx.fillRect(eliteBarX, eliteBarY, eliteBarWidth * hpPercent, eliteBarHeight);
            
            // 边框
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.strokeRect(eliteBarX, eliteBarY, eliteBarWidth, eliteBarHeight);
            
            // 血量文字
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 12px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(`${this.eliteName}: ${Math.ceil(this.hp)}/${this.maxHp}`, eliteBarX + eliteBarWidth / 2, eliteBarY + eliteBarHeight / 2 + 4);
        }
    }
}

// 怪物生成器
class MonsterSpawner {
    constructor(game) {
        this.game = game;
        this.initialSpawnInterval = 1000; // 初始 5 秒生成一只（前期较慢）
        this.minSpawnInterval = 500; // 最小 0.8 秒（后期最快）
        this.lastSpawnTime = 0;
        this.spawnAcceleration = 25; // 每秒减少 50ms 刷新间隔
        this.isSpawning = true; // 是否正在生成
        this.spawnRateMultiplier = 1.0; // 怪物生成速率倍率
    }
    
    // 更新
    update(currentTime, gameTime) {
        // 如果已停止生成，直接返回
        if (!this.isSpawning) return;
        
        // 根据游戏时间计算当前刷新间隔（随时间递减）
        const elapsedSeconds = gameTime / 1000;
        const baseInterval = Math.max(
            this.minSpawnInterval,
            this.initialSpawnInterval - (elapsedSeconds * this.spawnAcceleration)
        );
        
        // 应用速率倍率（倍率越高，间隔越短）
        const currentInterval = baseInterval / this.spawnRateMultiplier;
        
        if (currentTime - this.lastSpawnTime >= currentInterval) {
            this.spawn();
            this.lastSpawnTime = currentTime;
        }
    }
    
    // 停止生成
    stopSpawning() {
        this.isSpawning = false;
        console.log('普通怪物停止生成');
    }
    
    // 生成怪物
    spawn() {
        const canvas = this.game.canvas;
        const city = this.game.city;
        
        // 随机选择边缘位置
        const side = Utils.randomInt(0, 3);
        let x, y;
        
        switch (side) {
            case 0: // 上
                x = Utils.randomInt(0, canvas.width);
                y = -20;
                break;
            case 1: // 右
                x = canvas.width + 20;
                y = Utils.randomInt(0, canvas.height);
                break;
            case 2: // 下
                x = Utils.randomInt(0, canvas.width);
                y = canvas.height + 20;
                break;
            case 3: // 左
                x = -20;
                y = Utils.randomInt(0, canvas.height);
                break;
        }
        
        // 30% 概率生成远程怪物
        const type = Math.random() < 0.3 ? 'ranged' : 'melee';
        const monster = new Monster(this.game, x, y, type);
        
        this.game.monsters.push(monster);
    }
}
