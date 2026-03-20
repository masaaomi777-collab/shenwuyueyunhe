// ===================================
// 英雄系统
// ===================================

// 英雄定义
const HeroDefinitions = {
    [ElementType.FLAME]: {
        name: '烈焰使者',
        icon: '🔥',
        baseHp: 500,
        baseDamage: 40,
        attackSpeed: 1200,
        range: 350,
        skillName: '陨石天降',
        skillDescription: '召唤陨石砸向大片区域，造成高额伤害并留下燃烧地面'
    },
    [ElementType.ICE]: {
        name: '寒霜射手',
        icon: '❄️',
        baseHp: 400,
        baseDamage: 35,
        attackSpeed: 1000,
        range: 380,
        skillName: '暴风雪',
        skillDescription: '释放暴风雪，持续对大范围敌人造成伤害和减速'
    },
    [ElementType.LIGHTNING]: {
        name: '雷暴使者',
        icon: '⚡',
        baseHp: 450,
        baseDamage: 45,
        attackSpeed: 900,
        range: 320,
        skillName: '雷云',
        skillDescription: '召唤雷云，持续电击区域内所有敌人'
    },
    [ElementType.WIND]: {
        name: '风灵',
        icon: '💨',
        baseHp: 350,
        baseDamage: 30,
        attackSpeed: 700,
        range: 400,
        skillName: '巨型龙卷风',
        skillDescription: '释放巨型龙卷风，牵引并持续伤害敌人'
    },
    [ElementType.ROCK]: {
        name: '岩盾卫士',
        icon: '🪨',
        baseHp: 800,
        baseDamage: 35,
        attackSpeed: 1600,
        range: 280,
        skillName: '岩石壁垒',
        skillDescription: '升起岩石壁垒，阻挡敌人前进并保护友军'
    },
    [ElementType.SHADOW]: {
        name: '暗影刺客',
        icon: '🌑',
        baseHp: 380,
        baseDamage: 50,
        attackSpeed: 1000,
        range: 300,
        skillName: '暗杀',
        skillDescription: '瞬移到最强敌人身后，造成巨额单体伤害；若目标死亡，则刷新冷却'
    }
};

// 英雄类
class Hero {
    constructor(game, elementType, x, y) {
        this.game = game;
        this.elementType = elementType;
        this.x = x;
        this.y = y;
        
        // 获取英雄配置
        const config = HeroDefinitions[elementType];
        if (config) {
            this.name = config.name;
            this.icon = config.icon;
            this.maxHp = config.baseHp;
            this.currentHp = config.baseHp;
            this.damage = config.baseDamage;
            this.attackSpeed = config.attackSpeed;
            this.range = config.range;
            this.skillName = config.skillName;
            this.skillDescription = config.skillDescription;
        }
        
        this.lastAttackTime = 0;
        this.lastSkillTime = 0;
        this.skillCooldown = 8000; // 8 秒大招 CD
        this.target = null;
        this.isDead = false;
        this.radius = 25;
        
        // 移动相关
        this.targetX = x;
        this.targetY = y;
        this.moveSpeed = 1.2;
        this.moveTimer = 0;
        this.moveInterval = 3000; // 3 秒改变一次巡逻目标
        
        // 根据元素类型设置颜色
        this.color = bgColors[elementType] || '#ffd700';
        if (this.color.includes('gradient')) {
            // 如果是渐变色，提取主要颜色（简单处理）
            const colors = {
                [ElementType.FLAME]: '#ff4d4d',
                [ElementType.ICE]: '#4da6ff',
                [ElementType.LIGHTNING]: '#ffd633',
                [ElementType.WIND]: '#4dff88',
                [ElementType.ROCK]: '#a67c52',
                [ElementType.SHADOW]: '#734dff'
            };
            this.color = colors[elementType] || '#ffd700';
        }
        
        console.log(`召唤英雄：${this.name}`);
        this.selectNewMoveTarget(); // 初始选择一个巡逻目标
    }
    
    // 更新（每帧调用）
    update(deltaTime, currentTime) {
        if (this.isDead) return;
        
        // 更新移动
        this.updateMovement(deltaTime, currentTime);
        
        // 寻找目标（优先攻击攻击范围内的敌人）
        if (!this.target || this.target.isDead) {
            this.findTarget();
        }
        
        // 攻击
        if (this.target && this.canAttack(currentTime)) {
            const dist = Utils.distance(this.x, this.y, this.target.x, this.target.y);
            if (dist <= this.range) {
                const attack = this.attack(currentTime);
                if (attack) {
                    this.game.executeAttack(attack);
                }
            } else {
                // 如果目标超出范围，重新找一个
                this.findTarget();
            }
        }
        
        // 使用技能
        if (this.target && this.canUseSkill(currentTime)) {
            const dist = Utils.distance(this.x, this.y, this.target.x, this.target.y);
            if (dist <= this.range * 1.2) { // 技能范围稍大
                this.useSkill(currentTime);
            }
        }
    }
    
    // 更新移动逻辑
    updateMovement(deltaTime, currentTime) {
        this.moveTimer += deltaTime;
        
        // 每隔一段时间选择新的巡逻目标
        if (this.moveTimer >= this.moveInterval) {
            this.selectNewMoveTarget();
            this.moveTimer = 0;
        }
        
        // 向目标点移动
        const dx = this.targetX - this.x;
        const dy = this.targetY - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist > 5) {
            this.x += (dx / dist) * this.moveSpeed;
            this.y += (dy / dist) * this.moveSpeed;
        }
    }
    
    // 选择新的巡逻目标（围绕城市巡逻）
    selectNewMoveTarget() {
        const city = this.game.city;
        const angle = Math.random() * Math.PI * 2;
        const distance = 80 + Math.random() * 100; // 距离城市 80-180 像素
        
        this.targetX = city.x + Math.cos(angle) * distance;
        this.targetY = city.y + Math.sin(angle) * distance;
        
        // 限制在画布范围内
        this.targetX = Utils.clamp(this.targetX, 50, this.game.canvas.width - 50);
        this.targetY = Utils.clamp(this.targetY, 50, this.game.canvas.height - 50);
    }
    
    // 寻找最近的敌人
    findTarget() {
        const monsters = this.game.monsters;
        let closestMonster = null;
        let closestDist = this.range;
        
        for (const monster of monsters) {
            if (monster.isDead) continue;
            
            const dist = Utils.distance(this.x, this.y, monster.x, monster.y);
            if (dist < closestDist) {
                closestDist = dist;
                closestMonster = monster;
            }
        }
        
        this.target = closestMonster;
        return closestMonster;
    }
    
    // 能否攻击
    canAttack(currentTime) {
        return currentTime - this.lastAttackTime >= this.attackSpeed;
    }
    
    // 攻击
    attack(currentTime) {
        if (!this.target || this.target.isDead) return null;
        
        this.lastAttackTime = currentTime;
        
        // 返回攻击信息
        return {
            target: this.target,
            damage: this.damage,
            type: this.elementType === ElementType.ICE || this.elementType === ElementType.LIGHTNING ? 'magic' : 'physical',
            source: 'hero'
        };
    }
    
    // 能否使用技能
    canUseSkill(currentTime) {
        return currentTime - this.lastSkillTime >= this.skillCooldown;
    }
    
    // 使用技能
    useSkill(currentTime) {
        if (!this.canUseSkill(currentTime)) return false;
        
        this.lastSkillTime = currentTime;
        console.log(`${this.name} 使用了技能：${this.skillName}`);
        
        // 触发技能攻击效果
        const attack = {
            type: 'area',
            buildingType: this.elementType,
            damage: this.damage * 3,
            x: this.target.x,
            y: this.target.y,
            range: 150,
            isHeroSkill: true
        };
        
        this.game.executeAreaAttack(attack);
        
        // 显示技能文字
        Utils.createParticle(this.x, this.y - 40, this.skillName, this.color);
        
        return true;
    }
    
    // 受到伤害
    takeDamage(amount) {
        this.currentHp -= amount;
        
        if (this.currentHp <= 0) {
            this.die();
            return true;
        }
        
        return false;
    }
    
    // 死亡
    die() {
        if (this.isDead) return;
        this.isDead = true;
        console.log(`${this.name} 阵亡`);
        
        Utils.createParticle(
            this.x,
            this.y,
            '💀',
            '#ff4757'
        );
    }
    
    // 治疗
    heal(amount) {
        this.currentHp = Math.min(this.maxHp, this.currentHp + amount);
    }
    
    // 获取图标
    getIcon() {
        return this.icon;
    }
    
    // 绘制
    draw(ctx) {
        if (this.isDead) return;
        
        ctx.save();
        
        // 绘制攻击范围（调试用）
        if (this.game.debug) {
            ctx.strokeStyle = `${this.color}40`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.range, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        // 绘制光环
        const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.radius + 10);
        gradient.addColorStop(0, `${this.color}60`);
        gradient.addColorStop(1, `${this.color}00`);
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius + 10, 0, Math.PI * 2);
        ctx.fill();
        
        // 绘制身体
        ctx.fillStyle = this.color;
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        // 绘制图标
        ctx.font = '24px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fff';
        ctx.fillText(this.icon, this.x, this.y);
        
        ctx.restore();
        
        // 绘制血条
        const hpPercent = Math.max(0, this.currentHp / this.maxHp);
        const barWidth = this.radius * 2;
        const barHeight = 4;
        
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(this.x - barWidth / 2, this.y - this.radius - 12, barWidth, barHeight);
        
        ctx.fillStyle = hpPercent > 0.3 ? '#4ecdc4' : '#ff6b6b';
        ctx.fillRect(this.x - barWidth / 2, this.y - this.radius - 12, barWidth * hpPercent, barHeight);
        
        // 绘制名字
        ctx.font = '10px Arial';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.strokeText(this.name, this.x, this.y + this.radius + 12);
        ctx.fillText(this.name, this.x, this.y + this.radius + 12);
    }
    // 获取类型
    getType() {
        return this.elementType;
    }
}
