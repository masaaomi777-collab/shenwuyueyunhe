// 游戏主类
class Game {
    constructor() {
        // Canvas 设置
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.resizeCanvas();
        
        // 游戏状态
        this.isRunning = false;
        this.paused = false;
        this.debug = false;
        
        // 关卡配置
        this.levelConfig = null; // 当前关卡配置
        this.directionChangesProcessed = []; // 已处理的朝向变化
        this.speedChangesProcessed = []; // 已处理的速度变化
        this.monsterRateChangesProcessed = []; // 已处理的怪物生成速率变化
        
        // 游戏时间（毫秒）
        this.totalGameTime = 300000; // 5 分钟
        this.gameTime = this.totalGameTime;
        this.lastFrameTime = 0;
        
        // Boss 战相关
        this.bossSpawned = false; // Boss 是否已生成
        this.bossKilled = false; // Boss 是否被击杀
        this.elite1Spawned = false; // 精英怪 1 是否已生成
        this.elite1Killed = false; // 精英怪 1 是否被击杀
        this.elite2Spawned = false; // 精英怪 2 是否已生成
        this.elite2Killed = false; // 精英怪 2 是否被击杀
        
        // 背景滚动（仅视觉效果）
        this.bgOffsetX = 0; // X 轴偏移
        this.bgOffsetY = 0; // Y 轴偏移
        this.bgScrollSpeed = 50; // 像素/秒
        this.normalScrollSpeed = 50; // 正常速度
        this.attackScrollSpeed = 10; // 被攻击时速度
        this.bgLoopDistance = 20000; // 每 20000 像素重置一次
        this.lastAttackTime = 0; // 城市最后受击时间
        
        // 游戏对象
        this.city = null;
        this.monsters = [];
        this.heroes = []; // 英雄单位列表
        this.monsterSpawner = null;
        this.elementGrid = null;
        this.skillSystem = null;
        
        // 游戏数据
        this.killCount = 0;
                
        // 金币系统
        this.gold = 0; // 金币数量
        this.exp = 0; // 经验值
        this.level = 1; // 当前等级
        this.expRequired = 15; // 升级所需经验值（初始）
                
        // 经验值来源统计（按元素类型）
        this.expSources = {
            [ElementType.FLAME]: 0,
            [ElementType.ICE]: 0,
            [ElementType.LIGHTNING]: 0,
            [ElementType.WIND]: 0,
            [ElementType.ROCK]: 0,
            [ElementType.SHADOW]: 0
        };
                
        // 元素能量系统
        this.elementEnergy = new ElementEnergySystem(this);
                
        // 已获得的强化技能（按元素分类）
        this.elementUpgrades = {
            flame: [],
            ice: [],
            lightning: [],
            wind: [],
            rock: [],
            shadow: []
        };
                
        // 元素合成/消除计数（用于增加格子）
        this.elementActionCount = 0; // 累计合成或消除的元素数
        this.actionsForNewCell = 5; // 每 5 个元素增加一个格子
        
        // 粒子和特效
        this.projectiles = [];
        this.areaEffects = []; // 范围效果列表
        
        // 宝箱系统
        this.chests = []; // 宝箱列表
        this.pendingRewards = []; // 暂存的奖励（当格子满时）
        
        // 绑定窗口事件
        window.addEventListener('resize', () => this.resizeCanvas());
        
        // 初始化游戏
        this.init();
    }
    
    // 调整画布大小
    resizeCanvas() {
        const container = document.getElementById('game-container');
        const rect = container.getBoundingClientRect();
        
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;
        
        // 9:16 比例
        if (this.canvas.width / this.canvas.height > 9 / 16) {
            this.canvas.width = this.canvas.height * 9 / 16;
        } else {
            this.canvas.height = this.canvas.width * 16 / 9;
        }
    }
    
    // 初始化游戏
    init() {
        // 创建城市（屏幕中心靠上）
        this.city = new City(this, this.canvas.width / 2, this.canvas.height * 0.35);
        
        // 创建怪物生成器（必须先于 loadLevel 创建）
        this.monsterSpawner = new MonsterSpawner(this);
        
        // 加载关卡配置（会设置初始速度和怪物速率）
        this.loadLevel();
        
        // 创建元素格子
        this.elementGrid = new ElementGrid(this);
        
        // 创建技能系统
        this.skillSystem = new SkillSystem(this);
        
        // 初始生成 3 个随机元素（新 6 元素）
        for (let i = 0; i < 3; i++) {
            this.elementGrid.addRandomElement();
        }
        
        // 创建 UI
        this.createElementEnergyUI();
        
        // 更新 UI
        this.updateUI();
    }
    
    // 创建元素能量 UI
    createElementEnergyUI() {
        const container = document.getElementById('game-container');
        
        // 如果已存在，先移除旧的
        const oldContainer = document.getElementById('element-energy-container');
        if (oldContainer) {
            oldContainer.remove();
        }
        
        // 创建右侧容器
        const energyContainer = document.createElement('div');
        energyContainer.id = 'element-energy-container';
        energyContainer.style.cssText = `
            position: absolute;
            top: 80px;
            right: 10px;
            left: auto !important; /* 确保不被 left: 50% 等样式干扰 */
            display: flex;
            flex-direction: column;
            gap: 15px;
            z-index: 40;
        `;
        
        // 为每个元素创建能量显示
        const elements = [
            { type: ElementType.FLAME, name: '火焰', color: '#dc2626' },
            { type: ElementType.ICE, name: '寒冰', color: '#2563eb' },
            { type: ElementType.LIGHTNING, name: '雷电', color: '#eab308' },
            { type: ElementType.WIND, name: '风', color: '#f8fafc' },
            { type: ElementType.ROCK, name: '岩石', color: '#92400e' },
            { type: ElementType.SHADOW, name: '暗影', color: '#a855f7' }
        ];
        
        elements.forEach(el => {
            const wrapper = document.createElement('div');
            wrapper.className = 'element-energy-item';
            wrapper.style.cssText = `
                display: flex;
                flex-direction: column;
                align-items: center;
                width: 80px;
            `;
            
            // 圆形图标容器
            const iconContainer = document.createElement('div');
            iconContainer.className = 'element-icon-container';
            iconContainer.dataset.elementType = el.type;
            iconContainer.style.cssText = `
                position: relative;
                width: 70px;
                height: 70px;
                border-radius: 50%;
                background: ${el.color};
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 32px;
                border: 3px solid #ffd700;
                box-shadow: 0 4px 8px rgba(0,0,0,0.3);
            `;
            
            // 图标
            const icon = document.createElement('span');
            icon.className = 'element-icon';
            icon.textContent = ElementIcon[el.type];
            
            // 等级数字
            const levelBadge = document.createElement('div');
            levelBadge.className = 'element-level-badge';
            levelBadge.dataset.elementType = el.type;
            levelBadge.style.cssText = `
                position: absolute;
                bottom: -5px;
                right: -5px;
                width: 28px;
                height: 28px;
                border-radius: 50%;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                border: 2px solid #ffd700;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 12px;
                font-weight: bold;
                color: white;
                box-shadow: 0 2px 4px rgba(0,0,0,0.3);
            `;
            levelBadge.textContent = '1'; // 初始等级
            
            // 能量条（同心圆环）
            const energyRing = document.createElement('div');
            energyRing.className = 'element-energy-ring';
            energyRing.dataset.elementType = el.type;
            energyRing.style.cssText = `
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                border-radius: 50%;
                background: conic-gradient(${el.color} 0deg, rgba(255, 255, 255, 0.1) 0deg);
                transition: background 0.3s ease;
            `;
            
            iconContainer.appendChild(icon);
            iconContainer.appendChild(levelBadge);
            iconContainer.appendChild(energyRing);
            wrapper.appendChild(iconContainer);
            
            // 元素名称
            const nameLabel = document.createElement('span');
            nameLabel.style.cssText = `
                margin-top: 5px;
                font-size: 12px;
                color: white;
                text-shadow: 0 1px 2px rgba(0,0,0,0.8);
            `;
            nameLabel.textContent = el.name;
            wrapper.appendChild(nameLabel);
            
            energyContainer.appendChild(wrapper);
        });
        
        container.appendChild(energyContainer);
        
        // 添加旋转到 CSS
        const style = document.createElement('style');
        style.textContent = `
            @keyframes rotate {
                from { transform: rotate(0deg); }
                to { transform: rotate(360deg); }
            }
        `;
        document.head.appendChild(style);
    }
        
    // 加载关卡配置
    loadLevel() {
        this.levelConfig = LevelConfig.getLevel();
        this.directionChangesProcessed = [];
        this.speedChangesProcessed = [];
        this.monsterRateChangesProcessed = [];
            
        // 设置初始背景移动速度
        if (this.levelConfig.speedChanges && this.levelConfig.speedChanges.length > 0) {
            const initialSpeed = this.levelConfig.speedChanges[0].speed;
            this.normalScrollSpeed = initialSpeed;
            this.bgScrollSpeed = initialSpeed;
        } else {
            this.normalScrollSpeed = 50;
            this.bgScrollSpeed = 50;
        }
        
        // 设置初始怪物生成速率
        if (this.levelConfig.monsterRateChanges && this.levelConfig.monsterRateChanges.length > 0) {
            const initialRate = this.levelConfig.monsterRateChanges[0].rate;
            if (this.monsterSpawner) {
                this.monsterSpawner.spawnRateMultiplier = initialRate;
            }
        }
            
        console.log('加载关卡配置:', this.levelConfig.name);
        console.log('朝向变化配置:', this.levelConfig.directionChanges);
        console.log('速度变化配置:', this.levelConfig.speedChanges);
        console.log('怪物生成速率配置:', this.levelConfig.monsterRateChanges);
    }
        
    // 开始游戏
    start() {
        this.isRunning = true;
        this.lastFrameTime = performance.now();
        this.gameLoop();
    }
    
    // 游戏循环
    gameLoop() {
        if (!this.isRunning) {
            return;
        }
        
        const currentTime = performance.now();
        const deltaTime = currentTime - this.lastFrameTime;
        this.lastFrameTime = currentTime;
        
        // 更新
        if (!this.paused) {
            this.update(deltaTime, currentTime);
        } else {
            console.log('[PAUSE] 游戏暂停');
        }
        
        // 渲染
        this.render();
        
        // 继续循环
        requestAnimationFrame(() => this.gameLoop());
    }
    
    // 更新游戏逻辑
    update(deltaTime, currentTime) {
        // 如果游戏暂停，不执行任何更新逻辑
        if (this.paused) return;

        // 计算已流逝的时间（秒）
        const elapsedSeconds = (this.totalGameTime - this.gameTime) / 1000;
        
        // 检查是否处于特殊战斗状态（精英怪或 Boss 存活）
        const isInSpecialBattle = (this.bossSpawned && !this.bossKilled) || 
                                  (this.elite1Spawned && !this.elite1Killed) || 
                                  (this.elite2Spawned && !this.elite2Killed);
        
        // 如果不是特殊战斗，更新游戏时间和背景移动
        if (!isInSpecialBattle) {
            this.gameTime -= deltaTime;
            
            // 检查 Boss 战胜利条件
            if (this.bossSpawned && this.bossKilled) {
                this.gameOver(true);
                return;
            }
            
            // 检查时间胜利条件（仅在未生成 Boss 时）
            if (!this.bossSpawned && this.gameTime <= 0) {
                this.gameOver(true);
                return;
            }
            
            // 检查是否生成 Boss（4 分 30 秒 = 270 秒）
            if (!this.bossSpawned && elapsedSeconds >= 270) {
                this.spawnBoss();
            }
            
            // 检查是否生成精英怪 1（1 分 30 秒 = 90 秒）
            if (!this.elite1Spawned && elapsedSeconds >= 90) {
                this.spawnElite1();
            }
            
            // 检查是否生成精英怪 2（3 分钟 = 180 秒）
            if (!this.elite2Spawned && elapsedSeconds >= 180) {
                this.spawnElite2();
            }
            
            // 根据关卡配置改变城市朝向
            this.updateCityDirection(elapsedSeconds);
            
            // 根据关卡配置更新怪物生成速率
            this.updateMonsterSpawnRate(elapsedSeconds);
            
            // 根据关卡配置更新背景移动速度
            this.updateScrollSpeed(elapsedSeconds, currentTime);
            
            // 根据城市朝向更新背景偏移
            switch (this.city.direction) {
                case 'up': // 城市向上，背景向下移动
                    this.bgOffsetY += (this.bgScrollSpeed * deltaTime) / 1000;
                    break;
                case 'down': // 城市向下，背景向上移动
                    this.bgOffsetY -= (this.bgScrollSpeed * deltaTime) / 1000;
                    break;
                case 'left': // 城市向左，背景向右移动
                    this.bgOffsetX += (this.bgScrollSpeed * deltaTime) / 1000;
                    break;
                case 'right': // 城市向右，背景向左移动
                    this.bgOffsetX -= (this.bgScrollSpeed * deltaTime) / 1000;
                    break;
            }
            
            // 无限循环：每 20000 像素重置一次
            if (Math.abs(this.bgOffsetY) > 20000) this.bgOffsetY = 0;
            if (Math.abs(this.bgOffsetX) > 20000) this.bgOffsetX = 0;
        }
        
        // 更新城市旋转
        if (this.city) {
            this.city.updateRotation(currentTime);
        }
        
        // 更新怪物生成器
        if (this.monsterSpawner) {
            this.monsterSpawner.update(currentTime, this.totalGameTime - this.gameTime);
        }
        
        // 更新怪物（应用背景偏移）
        this.monsters.forEach(monster => monster.update(deltaTime));
        
        // 更新英雄（不应用背景偏移）
        this.heroes.forEach(hero => hero.update(deltaTime, currentTime));
        
        // 清理死亡怪物和英雄
        this.monsters = this.monsters.filter(m => !m.isDead);
        this.heroes = this.heroes.filter(h => !h.isDead);
        
        // 城市自动攻击
        const attacks = this.city.autoAttack(currentTime) || [];
        attacks.forEach(attack => {
            if (this.executeAttack) this.executeAttack(attack);
        });
        
        // 更新抛射物
        this.updateProjectiles(deltaTime);
        
        // 更新范围效果
        this.updateAreaEffects(currentTime);
                
        // 尝试发放暂存奖励
        this.tryDeliverPendingRewards();
                
        // 更新 UI
        this.updateUI();
    }
    
    // 更新范围效果
    updateAreaEffects(currentTime) {
        if (!this.areaEffects) this.areaEffects = [];
        
        this.areaEffects = this.areaEffects.filter(effect => {
            const elapsed = currentTime - effect.startTime;
            if (elapsed >= effect.duration) {
                return false;
            }
            
            // 更新透明度
            effect.alpha = 0.8 * (1 - elapsed / effect.duration);
            return true;
        });
    }
    
    // 渲染游戏
    render() {
        const ctx = this.ctx;
        
        // 清空画布
        ctx.fillStyle = '#0f3460';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 绘制背景网格
        this.drawGrid();
        
        // 绘制城市（不应用背景偏移）
        this.city.draw(ctx);
        
        // 绘制英雄（不应用背景偏移）
        this.heroes.forEach(hero => hero.draw(ctx));
        
        // 绘制怪物（不应用背景偏移）
        this.monsters.forEach(monster => monster.draw(ctx));
        
        // 绘制范围效果
        this.drawAreaEffects(ctx);
        
        // 绘制抛射物
        this.projectiles.forEach(proj => this.drawProjectile(proj));
        
        // 绘制宝箱
        this.drawChests(ctx);
        
        // 绘制攻击范围（调试用，城市）
        if (this.debug) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(this.city.x, this.city.y, 300, 0, Math.PI * 2);
            ctx.stroke();
        }
    }
    
    // 绘制背景网格
    drawGrid() {
        const ctx = this.ctx;
        ctx.strokeStyle = 'rgba(210, 180, 70, 0.2)'; // 恢复 0.2 透明度
        ctx.lineWidth = 1; // 恢复 1 像素宽度
        
        const gridSize = 50;
        
        // 垂直线（随 bgOffsetX 移动）
        const totalCols = Math.ceil((this.canvas.width + this.bgLoopDistance * 2) / gridSize);
        for (let i = 0; i < totalCols; i++) {
            const x = (i * gridSize) - this.bgLoopDistance + (this.bgOffsetX % this.bgLoopDistance);
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, this.canvas.height);
            ctx.stroke();
        }
        
        // 水平线（随 bgOffsetY 移动，绘制足够的行数覆盖 20000 像素）
        const totalRows = Math.ceil((this.canvas.height + this.bgLoopDistance * 2) / gridSize);
        for (let i = 0; i < totalRows; i++) {
            const y = (i * gridSize) - this.bgLoopDistance + (this.bgOffsetY % this.bgLoopDistance);
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(this.canvas.width, y);
            ctx.stroke();
        }
    }
    
    // 绘制范围效果
    drawAreaEffects(ctx) {
        if (!this.areaEffects) return;
        
        this.areaEffects.forEach(effect => {
            // 处理特殊效果：闪电链
            if (effect.type === 'lightning_chain') {
                ctx.save();
                ctx.strokeStyle = '#fff';
                ctx.lineWidth = 3;
                ctx.shadowBlur = 10;
                ctx.shadowColor = '#4da6ff';
                ctx.beginPath();
                ctx.moveTo(effect.x1, effect.y1);
                // 绘制折线闪电
                const midX = (effect.x1 + effect.x2) / 2 + (Math.random() - 0.5) * 40;
                const midY = (effect.y1 + effect.y2) / 2 + (Math.random() - 0.5) * 40;
                ctx.lineTo(midX, midY);
                ctx.lineTo(effect.x2, effect.y2);
                ctx.stroke();
                ctx.restore();
                return;
            }
            
            // 防止非法数据
            if (!effect || typeof effect.x !== 'number' || typeof effect.y !== 'number') return;
            if (typeof effect.range !== 'number' || effect.range <= 0) return;
            if (typeof effect.alpha !== 'number' || effect.alpha < 0) return;
            
            ctx.save();
            
            // 根据建筑类型选择颜色
            let baseColor;
            switch (effect.buildingType) {
                case ElementType.FLAME:
                    baseColor = [255, 107, 107];
                    break;
                case ElementType.ICE:
                    baseColor = [78, 205, 196];
                    break;
                case ElementType.LIGHTNING:
                    baseColor = [255, 255, 0];
                    break;
                case ElementType.WIND:
                    baseColor = [255, 255, 255];
                    break;
                case ElementType.ROCK:
                    baseColor = [155, 155, 155];
                    break;
                case ElementType.SHADOW:
                    baseColor = [138, 43, 226];
                    break;
                case 'archer': // 兼容旧类型
                    baseColor = [255, 107, 107];
                    break;
                case 'magic':
                    baseColor = [78, 205, 196];
                    break;
                case 'knight':
                    baseColor = [255, 215, 0];
                    break;
                case 'wall':
                    baseColor = [155, 155, 155];
                    break;
                default:
                    baseColor = [255, 255, 255];
            }
            
            const alpha = Math.max(0, Math.min(1, effect.alpha));
            const strokeColor = `rgba(${baseColor[0]}, ${baseColor[1]}, ${baseColor[2]}, ${alpha})`;
            const fillColor = `rgba(${baseColor[0]}, ${baseColor[1]}, ${baseColor[2]}, ${alpha * 0.3})`;
            
            // 确保范围为正数
            const range = Math.max(1, effect.range);
            
            try {
                // 绘制范围圆
                ctx.strokeStyle = strokeColor;
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(effect.x, effect.y, range, 0, Math.PI * 2);
                ctx.stroke();
                
                // 绘制填充
                ctx.fillStyle = fillColor;
                ctx.fill();
                
                // 绘制冲击波（确保半径为正数）
                const waveProgress = Math.max(0, Math.min(1, 1 - alpha / 0.8));
                const waveRadius = Math.max(1, range * waveProgress * 1.5);
                
                ctx.strokeStyle = strokeColor;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(effect.x, effect.y, waveRadius, 0, Math.PI * 2);
                ctx.stroke();
            } catch (e) {
                console.error('绘制范围效果失败:', e, effect);
            }
            
            ctx.restore();
        });
    }
    
    // 城市普攻入口
    executeCityAttack(type, target, config) {
        if (!target || target.isDead) return;

        const damage = 10 * (config.damageMult || 1.0);
        
        // 特殊处理：雷电元素使用连锁闪电逻辑
        if (type === ElementType.LIGHTNING) {
            this.executeLightningSkill(this.city.x, this.city.y, {
                damage: damage,
                jumps: config.jumps || 3,
                target: target,
                buildingType: type
            });
        } else {
            // 其他元素发射抛射物
            this.createProjectile(this.city.x, this.city.y, target, damage, type, config.pierce || 0);
        }
    }

    // 执行攻击
    executeAttack(attack) {
        if (!attack || !attack.target) return;
        
        // 创建抛射物（使用实际坐标）
        this.createProjectile(this.city.x, this.city.y, attack.target, attack.damage, attack.type, attack.pierce || 0);
    }
    
    // 创建抛射物
    createProjectile(x, y, target, damage, type, pierce = 0) {
        const colors = {
            [ElementType.FLAME]: '#ff4d4d',
            [ElementType.ICE]: '#4da6ff',
            [ElementType.LIGHTNING]: '#ffd633',
            [ElementType.WIND]: '#ffffff',
            [ElementType.ROCK]: '#a67c52',
            [ElementType.SHADOW]: '#a855f7',
            'magic': '#4ecdc4',
            'archer': '#ff6b6b'
        };

        this.projectiles.push({
            x, y,
            target,
            damage,
            type,
            speed: 8, // 稍微加快速度
            pierce: pierce,
            color: colors[type] || '#ffffff'
        });
    }
    
    // 更新抛射物
    updateProjectiles(deltaTime) {
        this.projectiles = this.projectiles.filter(proj => {
            if (proj.target.isDead) {
                // 如果目标死了且没有穿透，销毁抛射物
                if (proj.pierce <= 0) return false;
                // 如果有穿透，寻找新目标
                const next = this.monsters.find(m => m !== proj.target && !m.isDead && Utils.distance(proj.x, proj.y, m.x, m.y) < 300);
                if (next) { proj.target = next; return true; }
                return false;
            }
            
            const dx = proj.target.x - proj.x;
            const dy = proj.target.y - proj.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist < proj.speed * 2) { // 稍微扩大判定范围，防止速度快导致跳过
                // 击中目标
                proj.target.takeDamage(proj.damage);
                
                // 应用元素效果（从 city.attackConfig 获取配置）
                const config = this.city.attackConfig[proj.type];
                if (config) {
                    if (proj.type === ElementType.FLAME && config.ignite) proj.target.applyDebuff('ignite', 3000);
                    if (proj.type === ElementType.ICE && Math.random() < (config.freezeChance || 0)) proj.target.applyDebuff('frozen', 1000);
                    if (proj.type === ElementType.SHADOW && (config.lifesteal || 0) > 0) this.city.heal(proj.damage * config.lifesteal);
                }
                
                // 穿透逻辑
                if (proj.pierce > 0) {
                    const next = this.monsters.find(m => m !== proj.target && !m.isDead && Utils.distance(proj.x, proj.y, m.x, m.y) < 200);
                    if (next) { proj.target = next; proj.pierce--; return true; }
                }
                return false;
            }
            
            // 移动抛射物
            proj.x += (dx / dist) * proj.speed;
            proj.y += (dy / dist) * proj.speed;
            
            return true;
        });
    }
    
    // 绘制抛射物
    drawProjectile(proj) {
        const ctx = this.ctx;
        
        ctx.fillStyle = proj.color;
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, 5, 0, Math.PI * 2);
        ctx.fill();
        
        // 光晕
        const gradient = ctx.createRadialGradient(proj.x, proj.y, 0, proj.x, proj.y, 10);
        gradient.addColorStop(0, proj.color);
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, 10, 0, Math.PI * 2);
        ctx.fill();
    }
    
    // 绘制宝箱
    drawChests(ctx) {
        if (!this.chests || this.chests.length === 0) return;
        
        this.chests.forEach(chest => {
            // 绘制宝箱光晕
            const gradient = ctx.createRadialGradient(
                chest.x, chest.y, 0,
                chest.x, chest.y, chest.radius * 1.5
            );
            gradient.addColorStop(0, 'rgba(255, 215, 0, 0.4)');
            gradient.addColorStop(1, 'rgba(255, 215, 0, 0)');
            
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(chest.x, chest.y, chest.radius * 1.5, 0, Math.PI * 2);
            ctx.fill();
            
            // 绘制宝箱本体
            ctx.fillStyle = chest.isOpen ? 'rgba(255, 215, 0, 0.3)' : chest.color;
            ctx.beginPath();
            ctx.arc(chest.x, chest.y, chest.radius, 0, Math.PI * 2);
            ctx.fill();
            
            // 绘制宝箱边框
            ctx.strokeStyle = '#ffd700';
            ctx.lineWidth = 3;
            ctx.stroke();
            
            // 绘制宝箱图标
            ctx.font = 'bold 24px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#fff';
            ctx.fillText(chest.icon, chest.x, chest.y);
            
            // 如果宝箱已开启，显示开启动画
            if (chest.isOpen) {
                const pulseSize = chest.radius + Math.sin(Date.now() / 100) * 5;
                ctx.strokeStyle = `rgba(255, 215, 0, ${0.5 + Math.sin(Date.now() / 100) * 0.3})`;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(chest.x, chest.y, pulseSize, 0, Math.PI * 2);
                ctx.stroke();
            }
        });
    }
    
    // 怪物被击杀
    onMonsterKilled(monster) {
        this.killCount++;
        
        // 根据怪物类型给予金币奖励
        if (monster.isElite || monster.isBoss) {
            // 精英怪/Boss：5 金币
            this.gold += 5;
            console.log(`获得：+5💰 金币`);
        } else {
            // 普通怪：1 金币
            this.gold += 1;
            console.log(`获得：+1💰 金币`);
        }
        
        // 更新 UI 显示
        this.updateResourceUI();
    }
    
    // 元素合成
    onElementMerged(element) {
        // 检查是否满星（3 星）- 召唤英雄
        if (element.isMaxStar()) {
            console.log('满星元素：召唤英雄！');
                
            // 触发范围攻击
            const attack = this.city.useElement(element);
            if (attack && attack.type === 'area') {
                this.executeAreaAttack(attack);
            }
                
            // 召唤英雄
            this.summonHero(element.type);
        } else {
            // 非满星元素：正常攻击
            const attack = this.city.useElement(element);
            if (attack) {
                if (attack.type === 'area') {
                    this.executeAreaAttack(attack);
                } else {
                    this.executeAttack(attack);
                }
            }
        }
            
        // 记录合成动作，检查是否增加格子
        this.elementActionCount++;
        this.checkAddNewCell();
    }
        
    // 创建元素技能特效（临时效果）
    createElementSkillEffect(elementType) {
        const skillNames = {
            [ElementType.FLAME]: '🔥 炎爆！',
            [ElementType.ICE]: '❄️ 冰霜新星！',
            [ElementType.LIGHTNING]: '⚡ 连锁闪电！',
            [ElementType.WIND]: '💨 龙卷风！',
            [ElementType.ROCK]: '🪨 地刺！',
            [ElementType.SHADOW]: '🌑 死亡印记！'
        };
        
        const skillName = skillNames[elementType] || '✨ 技能！';
        
        // 使用全局 Utils.createParticle
        Utils.createParticle(
            this.canvas.width / 2,
            this.canvas.height / 2,
            skillName,
            '#ffd700',
            50
        );
        
        // TODO: 实现具体的技能效果
    }
        
    // 玩家升级检查
    checkLevelUp() {
        while (this.exp >= this.expRequired && this.level < 15) {
            // 本次升级消耗的经验值
            const consumedExp = this.expRequired;
            
            // 升级
            this.exp -= this.expRequired;
            this.level++;
                
            // 递增下一级所需经验值（等差数列，公差 8）
            this.expRequired += 8;
                
            console.log(`升级到 ${this.level} 级！`);
                
            // 100% 触发强化选择，传入消耗的经验值和来源统计
            this.showSkillSelection(consumedExp, {...this.expSources});
                
            // 显示升级特效
            Utils.createParticle(
                this.canvas.width / 2,
                this.canvas.height / 2,
                `🎉 升级到 ${this.level} 级！`,
                '#ffd700'
            );
        }
    }
    
    // 抽取随机元素
    drawElement() {
        // 检查金币是否足够
        if (this.gold < 5) {
            console.log('金币不足，需要 5 金币');
            return false;
        }
        
        // 检查是否有空位
        const emptyCell = this.elementGrid.getEmptyCell();
        if (!emptyCell) {
            console.log('格子已满，无法抽取');
            return false;
        }
        
        // 扣除金币
        this.gold -= 5;
        
        // 创建随机 1 星元素（从 6 个新元素中随机）
        const types = [
            ElementType.FLAME,
            ElementType.ICE,
            ElementType.LIGHTNING,
            ElementType.WIND,
            ElementType.ROCK,
            ElementType.SHADOW
        ];
        const type = Utils.randomChoice(types);
        const element = new Element(type, 1);
        
        // 放入空格子（使用解构获取 cell 对象）
        const { cell, row, col } = emptyCell;
        element.gridPos = { row, col };
        this.elementGrid.elements.push(element);
        this.elementGrid.renderCell(cell, element);
        
        console.log(`抽取到 ${element.getIcon()} ${element.name}`);
        
        // 更新 UI
        this.updateResourceUI();
        
        // 显示特效
        Utils.createParticle(
            this.canvas.width / 2,
            this.canvas.height / 2,
            `🎲 抽取 ${element.getIcon()}!`,
            '#4ecdc4'
        );
        
        return true;
    }
    
    // 元素使用
    onElementUsed(element) {
        // 检查是否 4 星元素 - 100% 召唤英雄，不触发强化
        if (element.star === 4) {
            console.log('4 星元素：召唤英雄！');
                
            // 触发范围攻击
            const attack = this.city.useElement(element);
            if (attack && attack.type === 'area') {
                this.executeAreaAttack(attack);
            }
                
            // 召唤英雄
            this.summonHero(element.type);
        } else {
            // 非 4 星元素：正常攻击
            const attack = this.city.useElement(element);
            if (attack) {
                if (attack.type === 'area') {
                    this.executeAreaAttack(attack);
                } else {
                    this.executeAttack(attack);
                }
            }
        }
            
        // 记录消除动作，检查是否增加格子
        this.elementActionCount++;
        this.checkAddNewCell();
    }
    
    // 显示技能选择（升级时）
    showSkillSelection(consumedExp = 0, expSources = {}) {
        this.skillSystem.show(consumedExp, expSources);
    }
    
    // 显示强化选择（能量满时）
    showUpgradeSelection(elementType) {
        const availableUpgrades = getRandomUpgrades(elementType, this.elementUpgrades[elementType]);
        
        if (availableUpgrades.length === 0) {
            console.log(`${ElementType[elementType]} 已无可用强化`);
            return;
        }
        
        // 随机选择 3 个
        const options = availableUpgrades.slice(0, 3);
        
        // TODO: 显示 UI 让玩家选择
        console.log('选择强化技能：', options.map(o => o.name).join(', '));
        
        // 暂时自动选择第一个（后续改为 UI 选择）
        this.chooseUpgrade(elementType, options[0]);
    }
    
    // 选择强化
    chooseUpgrade(elementType, skill) {
        // 添加到已拥有列表
        this.elementUpgrades[elementType].push(skill.id);
        
        // 重置能量
        this.elementEnergy.resetEnergy(elementType);
        
        console.log(`选择了强化：${skill.name}`);
        
        // TODO: 显示特效和 UI
    }
    
    // 执行范围政击
    executeAreaAttack(attack) {
        const x = attack.x || this.city.x;
        const y = attack.y || this.city.y;
        const type = attack.buildingType;
        
        switch (type) {
            case ElementType.FLAME: this.executeFlameSkill(x, y, attack); break;
            case ElementType.ICE: this.executeIceSkill(x, y, attack); break;
            case ElementType.LIGHTNING: this.executeLightningSkill(x, y, attack); break;
            case ElementType.WIND: this.executeWindSkill(x, y, attack); break;
            case ElementType.ROCK: this.executeRockSkill(x, y, attack); break;
            case ElementType.SHADOW: this.executeShadowSkill(x, y, attack); break;
            default: this.executeGenericAreaAttack(x, y, attack);
        }
    }

    executeGenericAreaAttack(x, y, attack) {
        const range = attack.range;
        const targets = this.monsters.filter(m => !m.isDead && Utils.distance(x, y, m.x, m.y) <= range);
        this.createAreaEffect(x, y, range, attack.buildingType, attack.isHeroSkill);
        targets.forEach(t => setTimeout(() => { if (!t.isDead) t.takeDamage(attack.damage); }, 200));
    }

    // 元素特定技能实现
    executeFlameSkill(x, y, attack) { this.executeGenericAreaAttack(x, y, attack); }
    executeIceSkill(x, y, attack) {
        const range = attack.range;
        const targets = this.monsters.filter(m => !m.isDead && Utils.distance(x, y, m.x, m.y) <= range);
        this.createAreaEffect(x, y, range, ElementType.ICE, attack.isHeroSkill);
        targets.forEach(t => { if (!t.isDead) { t.takeDamage(attack.damage); t.applyDebuff('frozen', 2000); } });
    }
    executeLightningSkill(x, y, attack) {
        let curX = x, curY = y, jumps = attack.jumps || 5, hit = new Set();
        const jump = (target) => {
            if (jumps <= 0 || !target || target.isDead) return;
            this.areaEffects.push({ type: 'lightning_chain', x1: curX, y1: curY, x2: target.x, y2: target.y, startTime: performance.now(), duration: 200 });
            target.takeDamage(attack.damage);
            hit.add(target); curX = target.x; curY = target.y; jumps--;
            const next = this.monsters.find(m => !hit.has(m) && !m.isDead && Utils.distance(curX, curY, m.x, m.y) < 300);
            if (next) setTimeout(() => jump(next), 100);
        };
        jump(attack.target || this.monsters.find(m => !m.isDead && Utils.distance(x, y, m.x, m.y) < 300));
    }
    executeWindSkill(x, y, attack) {
        const range = attack.range;
        this.createAreaEffect(x, y, range, ElementType.WIND, attack.isHeroSkill);
        const start = performance.now();
        const pull = () => {
            if (performance.now() - start > 2000) return;
            this.monsters.forEach(m => {
                if (!m.isDead && Utils.distance(x, y, m.x, m.y) <= range) {
                    m.x += (x - m.x) * 0.05; m.y += (y - m.y) * 0.05;
                    if (Math.random() < 0.1) m.takeDamage(attack.damage / 10);
                }
            });
            if (this.isRunning && !this.paused) requestAnimationFrame(pull);
        };
        pull();
    }
    executeRockSkill(x, y, attack) {
        const range = attack.range;
        const targets = this.monsters.filter(m => !m.isDead && Utils.distance(x, y, m.x, m.y) <= range);
        this.createAreaEffect(x, y, range, ElementType.ROCK, attack.isHeroSkill, 'spike');
        targets.forEach(t => {
            if (!t.isDead) {
                t.takeDamage(attack.damage);
                const dx = t.x - x, dy = t.y - y, d = Math.sqrt(dx*dx + dy*dy) || 1;
                t.x += (dx/d) * 50; t.y += (dy/d) * 50;
            }
        });
    }
    executeShadowSkill(x, y, attack) {
        const range = attack.range;
        const targets = this.monsters.filter(m => !m.isDead && Utils.distance(x, y, m.x, m.y) <= range);
        this.createAreaEffect(x, y, range, ElementType.SHADOW, attack.isHeroSkill);
        targets.forEach(t => { if (!t.isDead) { t.takeDamage(attack.damage); t.applyDebuff('marked', 5000); } });
    }

    // 创建范围效果
    createAreaEffect(x, y, range, buildingType, isHeroSkill = false, shape = 'circle') {
        const effect = {
            x, y,
            range,
            buildingType,
            isHeroSkill, // 英雄技能特效
            alpha: 0.8,
            startTime: performance.now(),
            duration: isHeroSkill ? 800 : 500, // 英雄技能效果更长
            shape: shape
        };
        
        this.areaEffects = this.areaEffects || [];
        this.areaEffects.push(effect);
    }
    
    // 创建特效
    createSpecialEffect(x, y, icon, color) {
        for (let i = 0; i < 8; i++) {
            const angle = (Math.PI * 2 * i) / 8;
            const distance = 30;
            const px = x + Math.cos(angle) * distance;
            const py = y + Math.sin(angle) * distance;
            
            setTimeout(() => {
                Utils.createParticle(px, py, icon, color);
            }, i * 50);
        }
    }
    
    // 检查是否增加新格子
    checkAddNewCell() {
        if (this.elementActionCount >= this.actionsForNewCell) {
            this.elementGrid.addCell();
            this.elementActionCount = 0;
        }
    }
    
    // 召唤英雄
    summonHero(elementType) {
        // 在城市附近生成英雄（使用实际坐标）
        const angle = Math.random() * Math.PI * 2;
        const distance = 80 + Math.random() * 40;
        const x = this.city.x + Math.cos(angle) * distance;
        const y = this.city.y + Math.sin(angle) * distance;
        
        // 根据元素类型创建英雄
        const hero = new Hero(this, elementType, x, y);
        this.heroes.push(hero);
        
        // 显示召唤特效
        this.createSpecialEffect(x, y, '✨', hero.color);
        
        Utils.createParticle(
            x,
            y - 40,
            `召唤 ${hero.name}！`,
            hero.color
        );
        
        console.log(`召唤了一个 ${hero.name}！`);
    }
    
    // 根据关卡配置更新城市朝向
    updateCityDirection(elapsedSeconds) {
        if (!this.levelConfig || !this.levelConfig.directionChanges) return;
        
        // 遍历所有朝向变化配置
        for (const change of this.levelConfig.directionChanges) {
            // 如果到达指定时间且未处理过
            if (elapsedSeconds >= change.time && !this.directionChangesProcessed.includes(change.time)) {
                console.log(`到达 ${change.time} 秒，改变朝向：${this.city.direction} -> ${change.direction}`);
                this.city.setDirection(change.direction);
                this.directionChangesProcessed.push(change.time);
            }
        }
    }
    
    // 根据关卡配置更新背景移动速度
    updateScrollSpeed(elapsedSeconds) {
        if (!this.levelConfig || !this.levelConfig.speedChanges) return;
        
        // 遍历所有速度变化配置
        for (const change of this.levelConfig.speedChanges) {
            // 如果到达指定时间且未处理过
            if (elapsedSeconds >= change.time && !this.speedChangesProcessed.includes(change.time)) {
                console.log(`到达 ${change.time} 秒，更新背景速度：${this.normalScrollSpeed} -> ${change.speed}px/s`);
                this.normalScrollSpeed = change.speed;
                // 如果当前不是被攻击状态，立即应用新速度
                const currentTime = performance.now();
                if (currentTime - this.lastAttackTime > 2000) {
                    this.bgScrollSpeed = this.normalScrollSpeed;
                }
                this.speedChangesProcessed.push(change.time);
            }
        }
    }
    
    // 根据关卡配置更新怪物生成速率
    updateMonsterSpawnRate(elapsedSeconds) {
        if (!this.levelConfig || !this.levelConfig.monsterRateChanges) return;
        
        // 遍历所有怪物生成速率变化配置
        for (const change of this.levelConfig.monsterRateChanges) {
            // 如果到达指定时间且未处理过
            if (elapsedSeconds >= change.time && !this.monsterRateChangesProcessed.includes(change.time)) {
                console.log(`到达 ${change.time} 秒，更新怪物生成速率：${this.monsterSpawner.spawnRateMultiplier} -> ${change.rate}x`);
                if (this.monsterSpawner) {
                    this.monsterSpawner.spawnRateMultiplier = change.rate;
                }
                this.monsterRateChangesProcessed.push(change.time);
            }
        }
    }
    
    // 生成 Boss
    spawnBoss() {
        this.bossSpawned = true;
        console.log('⚠️ BOSS 战开始！');
        
        // 从上方中间边缘外刷出
        const x = this.canvas.width / 2;
        const y = -50; // 边缘外 50 像素
        
        // 创建 Boss 怪物（近战类型）
        const boss = new Monster(this, x, y, 'melee');
        
        // 设置 Boss 属性
        boss.maxHp = 1000;
        boss.hp = 1000;
        boss.speed = 0.4;
        boss.damage = 50;
        boss.attackCooldown = 1500;
        boss.radius = 40; // Boss 体型更大
        boss.color = '#8b0000'; // 深红色
        boss.isBoss = true; // Boss 标记
        
        this.monsters.push(boss);
        
        // 显示 Boss 登场特效
        this.createSpecialEffect(x, y, '👹', '#ff0000');
        Utils.createParticle(
            x,
            y + 50,
            '⚠️ BOSS 降临！',
            '#ff0000'
        );
        
        // 暂停普通怪物生成
        this.monsterSpawner.stopSpawning();
    }
    
    // Boss 被击杀
    onBossKilled() {
        this.bossKilled = true;
        console.log('🎉 BOSS 被击杀！');
        
        // 显示胜利预告
        Utils.createParticle(
            this.city.x,
            this.city.y - 100,
            '🎉 BOSS 已击败！胜利！',
            '#ffd700'
        );
        
        // 恢复普通怪物生成（虽然 Boss 战后应该胜利了，但为了完整性）
        if (this.monsterSpawner) {
            this.monsterSpawner.isSpawning = true;
        }
    }
    
    // 生成精英怪 1
    spawnElite1() {
        this.elite1Spawned = true;
        console.log('⚠️ 精英怪 1 出现！');
        
        // 从上方中间边缘外刷出
        const x = this.canvas.width / 2;
        const y = -50; // 边缘外 50 像素
        
        // 创建精英怪 1（近战类型）
        const elite1 = new Monster(this, x, y, 'melee');
        
        // 设置精英怪 1 属性
        elite1.maxHp = 400;
        elite1.hp = 400;
        elite1.speed = 0.5;
        elite1.damage = 30;
        elite1.attackCooldown = 1500;
        elite1.radius = 25; // 精英怪体型较大
        elite1.color = '#ff8c00'; // 深橙色
        elite1.isElite = true; // 精英标记
        elite1.eliteName = '精英怪 1'; // 精英名称
        
        this.monsters.push(elite1);
        
        // 显示精英怪登场特效
        this.createSpecialEffect(x, y, '💪', '#ff8c00');
        Utils.createParticle(
            x,
            y + 50,
            '⚠️ 精英怪 1 降临！',
            '#ff8c00'
        );
        
        // 生成宝箱
        this.spawnChest();
        
        // 暂停普通怪物生成
        this.monsterSpawner.stopSpawning();
    }
    
    // 精英怪被击杀
    onEliteKilled(eliteName) {
        if (eliteName === '精英怪 1') {
            this.elite1Killed = true;
        } else if (eliteName === '精英怪 2') {
            this.elite2Killed = true;
        }
        console.log(`🎉 ${eliteName} 被击杀！`);
        
        // 显示击杀预告
        Utils.createParticle(
            this.city.x,
            this.city.y - 80,
            `🎉 ${eliteName} 已击败！`,
            '#ffd700'
        );
        
        // 开启宝箱
        this.openChest();
        
        // 恢复普通怪物生成
        if (this.monsterSpawner) {
            this.monsterSpawner.isSpawning = true;
        }
    }
    
    // 生成宝箱
    spawnChest() {
        // 随机位置（排除边缘）
        const margin = 100; // 距离边缘的最小距离
        const x = margin + Math.random() * (this.canvas.width - 2 * margin);
        const y = margin + Math.random() * (this.canvas.height - 2 * margin);
        
        const chest = {
            x: x,
            y: y,
            radius: 20,
            isOpen: false,
            icon: '🎁',
            color: '#ffd700'
        };
        
        this.chests.push(chest);
        
        console.log('🎁 宝箱生成在:', x, y);
    }
    
    // 开启宝箱
    openChest() {
        if (this.chests.length === 0) {
            console.log('没有可开启的宝箱');
            return;
        }
        
        // 找到第一个未开启的宝箱
        const chest = this.chests.find(c => !c.isOpen);
        if (!chest) {
            console.log('所有宝箱都已开启');
            return;
        }
        
        chest.isOpen = true;
        console.log('🎁 宝箱开启！');
        
        // 显示开启特效
        this.createSpecialEffect(chest.x, chest.y, '✨', '#ffd700');
        Utils.createParticle(
            chest.x,
            chest.y - 30,
            '🎁 宝箱开启！',
            '#ffd700'
        );
        
        // 生成奖励（3 星元素）
        setTimeout(() => {
            this.grantRandom3StarElement();
        }, 500);
        
        // 延迟移除宝箱
        setTimeout(() => {
            this.chests = this.chests.filter(c => c !== chest);
        }, 1000);
    }
    
    // 授予随机 3 星元素
    grantRandom3StarElement() {
        const types = [ElementType.WALL, ElementType.ARCHER, ElementType.MAGIC, ElementType.KNIGHT];
        const randomType = types[Math.floor(Math.random() * types.length)];
        const rewardElement = new Element(randomType, 3); // 3 星元素
        
        console.log('获得 3 星元素:', rewardElement.getIcon(), rewardElement.type);
        
        // 检查是否有空位
        const emptyCell = this.elementGrid.getEmptyCell();
        if (emptyCell) {
            // 有空位，直接放入
            emptyCell.setElement(rewardElement);
            console.log('格子有空位，直接放入');
            
            Utils.createParticle(
                this.city.x,
                this.city.y - 120,
                `获得 ${rewardElement.getIcon()} 3 星 ${rewardElement.type.toUpperCase()}!`,
                '#4ecdc4'
            );
        } else {
            // 无空位，暂存
            this.pendingRewards.push(rewardElement);
            console.log('格子已满，暂存奖励，当前暂存:', this.pendingRewards.length);
            
            Utils.createParticle(
                this.city.x,
                this.city.y - 120,
                `格子已满！${rewardElement.getIcon()} 3 星暂存`,
                '#ff6b6b'
            );
            
            // 显示暂存提示
            this.showPendingRewardNotice();
        }
    }
    
    // 显示暂存奖励提示
    showPendingRewardNotice() {
        if (this.pendingRewards.length === 0) return;
        
        const count = this.pendingRewards.length;
        Utils.createParticle(
            this.city.x,
            this.city.y - 150,
            `📦 待领取：${count}个 3 星元素`,
            '#ffa500'
        );
    }
    
    // 尝试发放暂存奖励
    tryDeliverPendingRewards() {
        if (this.pendingRewards.length === 0) return;
        
        let delivered = false;
        
        // 依次尝试放入暂存的奖励
        while (this.pendingRewards.length > 0) {
            const element = this.pendingRewards[0];
            const emptyCell = this.elementGrid.getEmptyCell();
            
            if (emptyCell) {
                emptyCell.setElement(element);
                this.pendingRewards.shift();
                delivered = true;
                
                console.log('📦 暂存的元素已放入:', element.getIcon());
                Utils.createParticle(
                    this.city.x,
                    this.city.y - 100,
                    `📦 领取 ${element.getIcon()} 3 星!`,
                    '#4ecdc4'
                );
            } else {
                break; // 没有空位了
            }
        }
        
        if (delivered) {
            this.showPendingRewardNotice();
        }
    }
    
    // 生成精英怪 2
    spawnElite2() {
        this.elite2Spawned = true;
        console.log('⚠️ 精英怪 2 出现！');
        
        // 从上方中间边缘外刷出
        const x = this.canvas.width / 2;
        const y = -50; // 边缘外 50 像素
        
        // 创建精英怪 2（远程类型）
        const elite2 = new Monster(this, x, y, 'ranged');
        
        // 设置精英怪 2 属性
        elite2.maxHp = 500;
        elite2.hp = 500;
        elite2.speed = 0.6;
        elite2.damage = 30;
        elite2.attackCooldown = 2000;
        elite2.range = 120; // 射程 120px
        elite2.radius = 25; // 精英怪体型较大
        elite2.color = '#9932cc'; // 深紫色
        elite2.isElite = true; // 精英标记
        elite2.eliteName = '精英怪 2'; // 精英名称
        
        this.monsters.push(elite2);
        
        // 显示精英怪登场特效
        this.createSpecialEffect(x, y, '🏹', '#9932cc');
        Utils.createParticle(
            x,
            y + 50,
            '⚠️ 精英怪 2 降临！',
            '#9932cc'
        );
        
        // 生成宝箱
        this.spawnChest();
        
        // 暂停普通怪物生成
        this.monsterSpawner.stopSpawning();
    }
    
    // 更新 UI
    updateUI() {
        // 更新时间
        const seconds = Math.max(0, Math.ceil(this.gameTime / 1000));
        document.getElementById('timer').textContent = seconds;
            
        // 更新击杀数
        document.getElementById('kill-count').textContent = this.killCount;
        
        // 新增：更新资源显示
        this.updateResourceUI();
        
        // 更新元素能量 UI
        this.updateElementEnergyUI();
            
        // Boss 战提示
        if (this.bossSpawned && !this.bossKilled) {
            document.getElementById('timer').style.color = '#ff4444';
            document.getElementById('timer').style.fontWeight = 'bold';
        } else {
            document.getElementById('timer').style.color = 'white';
            document.getElementById('timer').style.fontWeight = 'normal';
        }
        
        // 更新城市血条
        if (this.city) {
            this.city.updateCityHPBar();
        }
    }
    
    // 新增：更新资源 UI 显示
    updateResourceUI() {
        // 更新顶部的金币和经验显示
        const goldDisplays = document.querySelectorAll('#gold-count');
        goldDisplays.forEach(el => {
            if (el) el.textContent = this.gold;
        });
        
        const expDisplay = document.getElementById('exp-count');
        if (expDisplay) {
            expDisplay.textContent = this.exp;
        }
        
        // 更新等级和升级进度显示
        const levelDisplay = document.getElementById('level-display');
        const expProgress = document.getElementById('exp-progress');
        
        if (levelDisplay) {
            levelDisplay.textContent = this.level;
        }
        
        if (expProgress) {
            const expPercent = Math.min(100, (this.exp / this.expRequired) * 100);
            expProgress.style.width = expPercent + '%';
            expProgress.parentElement.title = `${this.exp}/${this.expRequired}`;
        }
        
        // 更新抽取按钮状态
        const drawBtn = document.getElementById('draw-btn');
        if (drawBtn) {
            if (this.gold < 5 || !this.elementGrid.getEmptyCell()) {
                drawBtn.disabled = true;
            } else {
                drawBtn.disabled = false;
            }
        }
    }
    
    // 更新元素能量 UI
    updateElementEnergyUI() {
        const elements = [
            ElementType.FLAME,
            ElementType.ICE,
            ElementType.LIGHTNING,
            ElementType.WIND,
            ElementType.ROCK,
            ElementType.SHADOW
        ];
        
        elements.forEach(type => {
            const energy = this.elementEnergy.getEnergy(type);
            const upgrades = this.elementUpgrades[type].length;
            
            // 更新等级徽章
            const levelBadge = document.querySelector(`.element-level-badge[data-element-type="${type}"]`);
            if (levelBadge) {
                levelBadge.textContent = (1 + upgrades).toString(); // 初始 1 级 + 强化数量
            }
            
            // 更新能量环（通过旋转角度显示进度，完整的圆环表示满能量）
            const energyRing = document.querySelector(`.element-energy-ring[data-element-type="${type}"]`);
            if (energyRing) {
                const percentage = Math.min(100, (energy / this.elementEnergy.maxEnergy) * 100);
                const angle = (percentage / 100) * 360;
                
                // 获取对应元素的颜色
                const colors = {
                    [ElementType.FLAME]: '#dc2626',
                    [ElementType.ICE]: '#2563eb',
                    [ElementType.LIGHTNING]: '#eab308',
                    [ElementType.WIND]: '#f8fafc',
                    [ElementType.ROCK]: '#92400e',
                    [ElementType.SHADOW]: '#a855f7'
                };
                const ringColor = colors[type] || '#fff';
                
                // 使用 conic-gradient 实现完整的圆环进度条
                energyRing.style.background = `conic-gradient(${ringColor} ${angle}deg, rgba(255, 255, 255, 0.1) ${angle}deg)`;
                
                // 如果能量满了，添加金色特效
                if (energy >= this.elementEnergy.maxEnergy) {
                    energyRing.style.boxShadow = '0 0 15px #ffd700';
                    energyRing.style.opacity = '1';
                } else {
                    energyRing.style.boxShadow = '';
                    energyRing.style.opacity = '0.8';
                }
            }
        });
    }
    
    // 游戏结束
    gameOver(victory) {
        this.isRunning = false;
            
        const modal = document.getElementById('game-over-modal');
        const result = document.getElementById('game-result');
        const stats = document.getElementById('game-stats');
            
        if (victory) {
            if (this.bossSpawned && this.bossKilled) {
                result.textContent = '🎉 击败 BOSS！胜利！';
            } else {
                result.textContent = '🎉 胜利！';
            }
            result.style.color = '#4ecdc4';
        } else {
            if (this.bossSpawned) {
                result.textContent = '💀 被 BOSS 击败';
            } else {
                result.textContent = '💀 失败';
            }
            result.style.color = '#ff6b6b';
        }
            
        let statsText = `击杀怪物：${this.killCount}`;
        if (this.bossSpawned) {
            statsText += ` | BOSS 战：${this.bossKilled ? '胜利' : '失败'}`;
        }
        stats.textContent = statsText;
            
        modal.classList.remove('hidden');
    }
    
    // 重新开始
    restart() {
        // 重置状态
        this.isRunning = false;
        this.paused = false;
        this.gameTime = this.totalGameTime;
        this.killCount = 0;
        this.killsForElement = 1; // 重置为初始值
        this.currentKillProgress = 0;
        this.elementActionCount = 0; // 重置元素动作计数
        this.bossSpawned = false; // 重置 Boss 状态
        this.bossKilled = false;
        this.elite1Spawned = false; // 重置精英怪状态
        this.elite1Killed = false;
        this.elite2Spawned = false;
        this.elite2Killed = false;
        this.chests = []; // 重置宝箱
        this.pendingRewards = []; // 重置暂存奖励
        this.monsters = [];
        this.heroes = []; // 清空英雄
        this.projectiles = [];
        this.areaEffects = []; // 重置范围效果
        this.gold = 0; // 重置金币
        this.exp = 0; // 重置经验值
        this.level = 1; // 重置等级
        this.expRequired = 15; // 重置升级所需经验
        
        // 重置经验值来源统计
        this.expSources = {
            [ElementType.FLAME]: 0,
            [ElementType.ICE]: 0,
            [ElementType.LIGHTNING]: 0,
            [ElementType.WIND]: 0,
            [ElementType.ROCK]: 0,
            [ElementType.SHADOW]: 0
        };
        
        // 隐藏弹窗
        document.getElementById('game-over-modal').classList.add('hidden');
        
        // 重新初始化
        this.init();
        
        // 开始游戏
        this.start();
    }
    
    // 暂停游戏
    togglePause() {
        if (!this.isRunning) return;
        
        this.paused = !this.paused;
        
        const pauseModal = document.getElementById('pause-modal');
        const pauseBtn = document.getElementById('pause-btn');
        
        if (this.paused) {
            pauseModal.classList.remove('hidden');
            pauseBtn.textContent = '▶️ 继续';
            console.log('游戏已暂停');
        } else {
            pauseModal.classList.add('hidden');
            pauseBtn.textContent = '⏸️ 暂停';
            console.log('游戏已继续');
        }
    }
}
