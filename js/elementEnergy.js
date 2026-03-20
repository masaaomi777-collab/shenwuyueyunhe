// ===================================
// 元素能量系统
// ===================================

class ElementEnergySystem {
    constructor(game) {
        this.game = game;
        // 每种元素的能量独立存储，上限 100
        this.energies = {
            flame: 0,
            ice: 0,
            lightning: 0,
            wind: 0,
            rock: 0,
            shadow: 0
        };
        this.maxEnergy = 100;
    }
    
    // 添加能量
    addEnergy(elementType, amount) {
        if (!this.energies[elementType]) return false;
        
        const oldEnergy = this.energies[elementType];
        this.energies[elementType] = Math.min(this.maxEnergy, this.energies[elementType] + amount);
        
        // 检查是否从不满到满（触发强化选择）
        const wasFull = oldEnergy >= this.maxEnergy;
        const isFull = this.energies[elementType] >= this.maxEnergy;
        
        if (!wasFull && isFull) {
            console.log(`${elementType} 元素能量已满，触发强化选择！`);
            return true; // 能量满了
        }
        
        return false;
    }
    
    // 获取当前能量
    getEnergy(elementType) {
        return this.energies[elementType] || 0;
    }
    
    // 重置能量（选择强化后）
    resetEnergy(elementType) {
        if (this.energies[elementType] !== undefined) {
            this.energies[elementType] = 0;
        }
    }
    
    // 获取所有元素能量显示
    getAllEnergiesDisplay() {
        const display = {};
        for (const type in this.energies) {
            display[type] = `${this.energies[type]}/${this.maxEnergy}`;
        }
        return display;
    }
}

// ===================================
// 主城普攻强化树
// ===================================

// 强化技能定义
const UpgradeSkills = {
    // ===== 火焰系 =====
    flame_A: {
        id: 'flame_A',
        name: '炽热火球',
        description: '火球伤害 +50%',
        elementType: ElementType.FLAME,
        tier: 'basic',
        requirements: []
    },
    flame_B: {
        id: 'flame_B',
        name: '点燃',
        description: '火球点燃敌人，造成持续伤害',
        elementType: ElementType.FLAME,
        tier: 'basic',
        requirements: []
    },
    flame_C: {
        id: 'flame_C',
        name: '急速射击',
        description: '火球攻击速度 +30%',
        elementType: ElementType.FLAME,
        tier: 'basic',
        requirements: []
    },
    flame_D: {
        id: 'flame_D',
        name: '二次爆炸',
        description: '火球爆炸后产生二次爆炸，额外伤害',
        elementType: ElementType.FLAME,
        tier: 'advanced',
        requirements: ['flame_A']
    },
    flame_E: {
        id: 'flame_E',
        name: '烈焰路径',
        description: '被点燃的敌人死亡时留下火堆，伤害路过敌人',
        elementType: ElementType.FLAME,
        tier: 'advanced',
        requirements: ['flame_B']
    },
    flame_F: {
        id: 'flame_F',
        name: '穿透',
        description: '火球可以穿透一个敌人',
        elementType: ElementType.FLAME,
        tier: 'advanced',
        requirements: ['flame_C']
    },
    flame_G: {
        id: 'flame_G',
        name: '火焰喷射',
        description: '普攻变为扇形火焰喷射，持续数秒',
        elementType: ElementType.FLAME,
        tier: 'ultimate',
        requirements: ['flame_D', 'flame_E']
    },
    
    // ===== 寒冰系 =====
    ice_A: {
        id: 'ice_A',
        name: '深度冻结',
        description: '冰箭减速效果增强，概率冻结敌人',
        elementType: ElementType.ICE,
        tier: 'basic',
        requirements: []
    },
    ice_B: {
        id: 'ice_B',
        name: '三重射击',
        description: '一次发射三枚冰箭，呈扇形',
        elementType: ElementType.ICE,
        tier: 'basic',
        requirements: []
    },
    ice_C: {
        id: 'ice_C',
        name: '暴击专精',
        description: '对被冻结的敌人伤害 +100%',
        elementType: ElementType.ICE,
        tier: 'basic',
        requirements: []
    },
    ice_D: {
        id: 'ice_D',
        name: '冻结光环',
        description: '被冻结敌人周围产生减速光环',
        elementType: ElementType.ICE,
        tier: 'advanced',
        requirements: ['ice_A']
    },
    ice_E: {
        id: 'ice_E',
        name: '冰雹风暴',
        description: '主城上空自动落下冰雹攻击随机敌人',
        elementType: ElementType.ICE,
        tier: 'advanced',
        requirements: ['ice_B']
    },
    ice_F: {
        id: 'ice_F',
        name: '穿透冰冻',
        description: '冰箭可穿透并减速多个敌人',
        elementType: ElementType.ICE,
        tier: 'advanced',
        requirements: ['ice_C']
    },
    ice_G: {
        id: 'ice_G',
        name: '冰霜风暴',
        description: '普攻变为范围冰霜风暴，持续减速和伤害',
        elementType: ElementType.ICE,
        tier: 'ultimate',
        requirements: ['ice_E', 'ice_F']
    },
    
    // ===== 雷电系 =====
    lightning_A: {
        id: 'lightning_A',
        name: '连锁增强',
        description: '闪电链弹射次数 +3',
        elementType: ElementType.LIGHTNING,
        tier: 'basic',
        requirements: []
    },
    lightning_B: {
        id: 'lightning_B',
        name: '过载',
        description: '闪电链有几率触发二次伤害',
        elementType: ElementType.LIGHTNING,
        tier: 'basic',
        requirements: []
    },
    lightning_C: {
        id: 'lightning_C',
        name: '暴击大师',
        description: '闪电箭暴击率 +50%',
        elementType: ElementType.LIGHTNING,
        tier: 'basic',
        requirements: []
    },
    lightning_D: {
        id: 'lightning_D',
        name: '雷云',
        description: '弹射后留下雷云，持续电击周围敌人',
        elementType: ElementType.LIGHTNING,
        tier: 'advanced',
        requirements: ['lightning_A']
    },
    lightning_E: {
        id: 'lightning_E',
        name: '麻痹',
        description: '过载时可麻痹敌人',
        elementType: ElementType.LIGHTNING,
        tier: 'advanced',
        requirements: ['lightning_B']
    },
    lightning_F: {
        id: 'lightning_F',
        name: '暴击弹射',
        description: '暴击时额外弹射一次',
        elementType: ElementType.LIGHTNING,
        tier: 'advanced',
        requirements: ['lightning_C']
    },
    lightning_G: {
        id: 'lightning_G',
        name: '持续落雷',
        description: '普攻变为持续落雷，自动攻击范围内所有敌人',
        elementType: ElementType.LIGHTNING,
        tier: 'ultimate',
        requirements: ['lightning_D', 'lightning_F']
    },
    
    // ===== 风系 =====
    wind_A: {
        id: 'wind_A',
        name: '穿透风刃',
        description: '风刃可穿透一个敌人',
        elementType: ElementType.WIND,
        tier: 'basic',
        requirements: []
    },
    wind_B: {
        id: 'wind_B',
        name: '虚弱',
        description: '风刃降低敌人攻速和移速',
        elementType: ElementType.WIND,
        tier: 'basic',
        requirements: []
    },
    wind_C: {
        id: 'wind_C',
        name: '急速',
        description: '每次命中增加自身攻速（可叠加）',
        elementType: ElementType.WIND,
        tier: 'basic',
        requirements: []
    },
    wind_D: {
        id: 'wind_D',
        name: '引力场',
        description: '风刃路径产生吸引力，拉扯附近敌人',
        elementType: ElementType.WIND,
        tier: 'advanced',
        requirements: ['wind_A']
    },
    wind_E: {
        id: 'wind_E',
        name: '破甲',
        description: '减速同时降低敌人护甲和抗性',
        elementType: ElementType.WIND,
        tier: 'advanced',
        requirements: ['wind_B']
    },
    wind_F: {
        id: 'wind_F',
        name: '极限急速',
        description: '攻速增益叠加上限提高',
        elementType: ElementType.WIND,
        tier: 'advanced',
        requirements: ['wind_C']
    },
    wind_G: {
        id: 'wind_G',
        name: '风之领域',
        description: '主城周围产生风场，偏转远程攻击并减速近身敌人',
        elementType: ElementType.WIND,
        tier: 'ultimate',
        requirements: ['wind_D', 'wind_E']
    },
    
    // ===== 岩石系 =====
    rock_A: {
        id: 'rock_A',
        name: '重击',
        description: '投石变为巨石，眩晕第一个命中的敌人',
        elementType: ElementType.ROCK,
        tier: 'basic',
        requirements: []
    },
    rock_B: {
        id: 'rock_B',
        name: '碎裂',
        description: '投石碎裂，造成范围溅射伤害',
        elementType: ElementType.ROCK,
        tier: 'basic',
        requirements: []
    },
    rock_C: {
        id: 'rock_C',
        name: '岩盾',
        description: '每次命中获得可叠加的物理护盾',
        elementType: ElementType.ROCK,
        tier: 'basic',
        requirements: []
    },
    rock_D: {
        id: 'rock_D',
        name: '地震',
        description: '巨石落地引发地震，伤害并减速周围敌人',
        elementType: ElementType.ROCK,
        tier: 'advanced',
        requirements: ['rock_A']
    },
    rock_E: {
        id: 'rock_E',
        name: '反伤',
        description: '护盾存在时，对近战攻击者造成反伤',
        elementType: ElementType.ROCK,
        tier: 'advanced',
        requirements: ['rock_B']
    },
    rock_F: {
        id: 'rock_F',
        name: '厚盾',
        description: '护盾叠加层数上限提高',
        elementType: ElementType.ROCK,
        tier: 'advanced',
        requirements: ['rock_C']
    },
    rock_G: {
        id: 'rock_G',
        name: '岩刺壁垒',
        description: '普攻变为投掷一排岩刺，主城获得大量减伤',
        elementType: ElementType.ROCK,
        tier: 'ultimate',
        requirements: ['rock_D', 'rock_E']
    },
    
    // ===== 暗影系 =====
    shadow_A: {
        id: 'shadow_A',
        name: '持久诅咒',
        description: '持续伤害时间加倍',
        elementType: ElementType.SHADOW,
        tier: 'basic',
        requirements: []
    },
    shadow_B: {
        id: 'shadow_B',
        name: '斩杀',
        description: '对生命值低于 20% 的敌人造成斩杀',
        elementType: ElementType.SHADOW,
        tier: 'basic',
        requirements: []
    },
    shadow_C: {
        id: 'shadow_C',
        name: '生命偷取',
        description: '造成伤害时治疗自身',
        elementType: ElementType.SHADOW,
        tier: 'basic',
        requirements: []
    },
    shadow_D: {
        id: 'shadow_D',
        name: '瘟疫',
        description: '诅咒可传播给附近敌人',
        elementType: ElementType.SHADOW,
        tier: 'advanced',
        requirements: ['shadow_A']
    },
    shadow_E: {
        id: 'shadow_E',
        name: '幽影仆从',
        description: '斩杀时召唤一个幽影协助攻击',
        elementType: ElementType.SHADOW,
        tier: 'advanced',
        requirements: ['shadow_B']
    },
    shadow_F: {
        id: 'shadow_F',
        name: '强化吸取',
        description: '治疗量提高',
        elementType: ElementType.SHADOW,
        tier: 'advanced',
        requirements: ['shadow_C']
    },
    shadow_G: {
        id: 'shadow_G',
        name: '死亡低语',
        description: '普攻施加印记，叠加层数后永久提升对该类敌人的伤害',
        elementType: ElementType.SHADOW,
        tier: 'ultimate',
        requirements: ['shadow_D', 'shadow_E']
    }
};

// 获取可用的强化选项（满足条件但未学习的）
function getAvailableUpgrades(elementType, ownedUpgrades = []) {
    const available = [];
    
    for (const skillId in UpgradeSkills) {
        const skill = UpgradeSkills[skillId];
        
        // 必须是该元素类型
        if (skill.elementType !== elementType) continue;
        
        // 不能已经拥有
        if (ownedUpgrades.includes(skillId)) continue;
        
        // 检查前置条件
        const requirementsMet = skill.requirements.every(req => 
            ownedUpgrades.includes(req)
        );
        
        if (requirementsMet) {
            available.push(skill);
        }
    }
    
    return available;
}

// 随机选择 3 个可用强化
function getRandomUpgrades(elementType, ownedUpgrades = [], count = 3) {
    const available = getAvailableUpgrades(elementType, ownedUpgrades);
    
    // 打乱并选择
    const shuffled = available.sort(() => Math.random() - 0.5);
    return shuffled.slice(0, count);
}
