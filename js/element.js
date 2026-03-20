// 元素类型（新 6 元素系统）
const ElementType = {
    FLAME: 'flame',    // 火焰
    ICE: 'ice',        // 寒冰
    LIGHTNING: 'lightning', // 雷电
    WIND: 'wind',      // 风
    ROCK: 'rock',      // 岩石
    SHADOW: 'shadow'   // 暗影
};

// 元素图标
const ElementIcon = {
    [ElementType.FLAME]: '🔥',
    [ElementType.ICE]: '❄️',
    [ElementType.LIGHTNING]: '⚡',
    [ElementType.WIND]: '💨',
    [ElementType.ROCK]: '🪨',
    [ElementType.SHADOW]: '🌑'
};

// 元素背景颜色
const bgColors = {
    [ElementType.FLAME]: 'linear-gradient(135deg, #ff4d4d, #ff1a1a)',
    [ElementType.ICE]: 'linear-gradient(135deg, #4da6ff, #1a8cff)',
    [ElementType.LIGHTNING]: 'linear-gradient(135deg, #ffd633, #ffcc00)',
    [ElementType.WIND]: 'linear-gradient(135deg, #4dff88, #1aff66)',
    [ElementType.ROCK]: 'linear-gradient(135deg, #a67c52, #805d3b)',
    [ElementType.SHADOW]: 'linear-gradient(135deg, #734dff, #4d1aff)'
};

// 元素最大星级
const MAX_STAR = 3; // 最高 3 星，3 星可召唤英雄

// 元素基础数据配置
const ElementConfig = {
    [ElementType.FLAME]: {
        name: '火焰',
        baseDamage: 15,
        attackSpeed: 1000, // 毫秒/次
        range: 300,
        skillName: '炎爆',
        energyGain: 20 // 每次合成获得的能量
    },
    [ElementType.ICE]: {
        name: '寒冰',
        baseDamage: 12,
        attackSpeed: 1200,
        range: 320,
        skillName: '冰霜新星',
        energyGain: 20
    },
    [ElementType.LIGHTNING]: {
        name: '雷电',
        baseDamage: 18,
        attackSpeed: 900,
        range: 280,
        skillName: '连锁闪电',
        energyGain: 20
    },
    [ElementType.WIND]: {
        name: '风',
        baseDamage: 14,
        attackSpeed: 800,
        range: 350,
        skillName: '龙卷风',
        energyGain: 20
    },
    [ElementType.ROCK]: {
        name: '岩石',
        baseDamage: 25,
        attackSpeed: 1500,
        range: 250,
        skillName: '地刺',
        energyGain: 20
    },
    [ElementType.SHADOW]: {
        name: '暗影',
        baseDamage: 20,
        attackSpeed: 1100,
        range: 300,
        skillName: '死亡印记',
        energyGain: 20
    }
};

// 元素类
class Element {
    constructor(type, star = 1) {
        this.type = type;
        this.star = Math.min(MAX_STAR, Math.max(1, star)); // 星级 1-3
        this.id = Date.now() + Math.random();
        
        // 获取元素配置
        const config = ElementConfig[type];
        if (config) {
            this.name = config.name;
            this.baseDamage = config.baseDamage;
            this.attackSpeed = config.attackSpeed;
            this.range = config.range;
        }
    }
    
    // 获取元素强度值
    getPower() {
        return Math.pow(2, this.star - 1) * 10; // 1 星=10, 2 星=20, 3 星=40
    }
        
    // 获取元素技能名称
    getSkillName() {
        const config = ElementConfig[this.type];
        return config ? config.skillName : '未知技能';
    }
        
    // 获取能量增益值
    getEnergyGain() {
        const config = ElementConfig[this.type];
        return config ? config.energyGain : 20;
    }
        
    // 是否为满星（可召唤英雄）
    isMaxStar() {
        return this.star >= MAX_STAR;
    }
    
    // 获取图标
    getIcon() {
        return ElementIcon[this.type];
    }
    
    // 获取星级显示
    getStarDisplay() {
        return '⭐'.repeat(this.star);
    }
    
    // 能否与另一元素合成
    canMergeWith(other) {
        return other && 
               this.type === other.type && 
               this.star === other.star && 
               this.star < MAX_STAR; // 达到最高星级不能再合成
    }
    
    // 合成
    merge(other) {
        if (this.canMergeWith(other)) {
            return new Element(this.type, this.star + 1);
        }
        return null;
    }
    
    // 克隆
    clone() {
        return new Element(this.type, this.star);
    }
}
