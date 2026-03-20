// 元素格子管理器
class ElementGrid {
    constructor(game) {
        this.game = game;
        this.container = document.getElementById('element-grid');
        this.rows = [];
        this.maxRows = 10;
        this.cellsPerRow = 8;
        this.elements = []; // 存储所有元素
        this.totalCells = 0; // 当前总格子数
            
        // 固定 3 行，不再动态增加
        this.fixedRows = 3;
            
        // 拖拽状态
        this.draggedElement = null;
        this.draggedCell = null;
        this.dragStartPos = { x: 0, y: 0 };
        this.isDragging = false;
        this.dragPreview = null; // 拖拽预览元素
            
        // 初始化：创建 3 行，每行 8 个格子
        this.initializeGrid();
            
        // 绑定事件
        this.bindEvents();
    }
    
    // 初始化网格（固定 3 行，每行 8 个格子）
    initializeGrid() {
        // 创建 3 行容器
        for (let i = 0; i < this.fixedRows; i++) {
            const rowElement = document.createElement('div');
            rowElement.className = 'grid-row';
            this.container.appendChild(rowElement);
            
            const rowArray = [];
            this.rows.push(rowArray);
                
            // 每行添加 8 个格子
            for (let j = 0; j < this.cellsPerRow; j++) {
                const cell = document.createElement('div');
                cell.className = 'grid-cell empty';
                cell.dataset.row = i;
                cell.dataset.col = j;
                
                rowElement.appendChild(cell);
                rowArray.push(cell);
                this.totalCells++;
            }
        }
        
        console.log(`初始化完成，共创建 ${this.totalCells} 个格子（${this.fixedRows}行 x ${this.cellsPerRow}列）`);
    }
    
    // 添加一个新格子（保留此方法但不再使用）
    addCell() {
        // 检查是否已达到固定行数
        if (this.rows.length >= this.fixedRows) {
            console.log('已达到固定行数，无法添加更多格子');
            return;
        }
        
        // 如果还没有行，先创建第一行
        if (this.rows.length === 0) {
            const row = document.createElement('div');
            row.className = 'grid-row';
            this.container.appendChild(row);
            this.rows.push([]);
        }
        
        // 找到最后一个不满的行
        let targetRow = null;
        let targetRowIndex = -1;
        
        for (let i = 0; i < this.rows.length; i++) {
            if (this.rows[i].length < this.cellsPerRow) {
                targetRow = this.rows[i];
                targetRowIndex = i;
                break;
            }
        }
        
        // 如果所有行都满了，且未达到最大行数，创建新行
        if (!targetRow) {
            if (this.rows.length >= this.fixedRows) {
                console.log('已达到固定行数，无法添加更多格子');
                return;
            }
                
            const row = document.createElement('div');
            row.className = 'grid-row';
            this.container.appendChild(row);
            targetRow = [];
            targetRowIndex = this.rows.length;
            this.rows.push(targetRow);
        }
            
        // 在目标行中添加一个格子
        const cell = document.createElement('div');
        cell.className = 'grid-cell empty';
        cell.dataset.row = targetRowIndex;
        cell.dataset.col = targetRow.length;
            
        const rowElement = this.container.children[targetRowIndex];
        rowElement.appendChild(cell);
        targetRow.push(cell);
        this.totalCells++;
            
        console.log(`添加了一个格子，当前总格子数：${this.totalCells}`);
    }
    bindEvents() {
        // 鼠标事件
        this.container.addEventListener('mousedown', (e) => this.onPointerDown(e));
        document.addEventListener('mousemove', (e) => this.onPointerMove(e));
        document.addEventListener('mouseup', (e) => this.onPointerUp(e));
        
        // 触摸事件（注意：传递的是 Touch 对象，不是 Event）
        this.container.addEventListener('touchstart', (e) => this.onTouchStart(e), { passive: false });
        document.addEventListener('touchmove', (e) => this.onTouchMove(e), { passive: false });
        document.addEventListener('touchend', (e) => this.onTouchEnd(e));
    }
    
    // 指针按下
    onPointerDown(e) {
        const cell = e.target.closest('.grid-cell');
        if (!cell || cell.classList.contains('empty')) return;
        
        const element = this.getElementAtCell(cell);
        if (!element) return;
        
        this.draggedElement = element;
        this.draggedCell = cell;
        this.dragStartPos = { x: e.clientX, y: e.clientY };
        this.isDragging = false;
        
        e.preventDefault();
    }
    
    // 触摸开始
    onTouchStart(e) {
        const touch = e.touches[0];
        const cell = touch.target.closest('.grid-cell');
        if (!cell || cell.classList.contains('empty')) return;
        
        const element = this.getElementAtCell(cell);
        if (!element) return;
        
        this.draggedElement = element;
        this.draggedCell = cell;
        this.dragStartPos = { x: touch.clientX, y: touch.clientY };
        this.isDragging = false;
        
        e.preventDefault();
    }
    
    // 指针移动
    onPointerMove(e) {
        if (!this.draggedElement) return;
        
        const dx = e.clientX - this.dragStartPos.x;
        const dy = e.clientY - this.dragStartPos.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist > 10 && !this.isDragging) {
            this.isDragging = true;
            this.draggedCell.classList.add('dragging');
            
            // 创建拖拽预览
            this.createDragPreview(e.clientX, e.clientY);
        }
        
        if (this.isDragging) {
            // 更新拖拽预览位置
            this.updateDragPreview(e.clientX, e.clientY);
            
            // 检查合成目标
            this.checkMergeTarget(e);
            
            // 检查是否拖到战场
            this.checkBattlefieldDrop(e);
        }
        
        e.preventDefault();
    }
    
    // 触摸移动
    onTouchMove(e) {
        if (!this.draggedElement) return;
        
        const touch = e.touches[0];
        const dx = touch.clientX - this.dragStartPos.x;
        const dy = touch.clientY - this.dragStartPos.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist > 10 && !this.isDragging) {
            this.isDragging = true;
            this.draggedCell.classList.add('dragging');
            
            // 创建拖拽预览
            this.createDragPreview(touch.clientX, touch.clientY);
        }
        
        if (this.isDragging) {
            // 更新拖拽预览位置
            this.updateDragPreview(touch.clientX, touch.clientY);
            
            // 检查合成目标
            this.checkMergeTarget(touch);
            
            // 检查是否拖到战场
            this.checkBattlefieldDrop(touch);
        }
        
        e.preventDefault();
    }
    
    // 触摸释放
    onTouchEnd(e) {
        if (!this.draggedElement) return;
        
        const touch = e.changedTouches[0];
        
        if (this.isDragging) {
            // 检查是否在另一个格子上
            const targetCell = this.getCellAtPosition(touch.clientX, touch.clientY);
            
            if (targetCell && targetCell !== this.draggedCell) {
                const targetElement = this.getElementAtCell(targetCell);
                
                if (targetElement && this.draggedElement.canMergeWith(targetElement)) {
                    // 合成：新元素放在目标位置
                    this.mergeElements(this.draggedCell, targetCell, true);
                } else if (!targetElement) {
                    // 移动到空格子
                    this.moveElement(this.draggedCell, targetCell);
                }
            } else if (this.isOverBattlefield(touch.clientY)) {
                // 拖到战场，使用元素
                this.useElementOnBattlefield(this.draggedElement, this.draggedCell);
            }
            
            // 清除拖拽标记
            this.draggedCell.classList.remove('dragging');
            this.clearMergeTargets();
            this.removeDragPreview();
        }
        
        this.draggedElement = null;
        this.draggedCell = null;
        this.isDragging = false;
    }
    
    // 指针释放
    onPointerUp(e) {
        if (!this.draggedElement) return;
        
        if (this.isDragging) {
            // 检查是否在另一个格子上
            const targetCell = this.getCellAtPosition(e.clientX, e.clientY);
            
            if (targetCell && targetCell !== this.draggedCell) {
                const targetElement = this.getElementAtCell(targetCell);
                
                if (targetElement && this.draggedElement.canMergeWith(targetElement)) {
                    // 合成：新元素放在目标位置
                    this.mergeElements(this.draggedCell, targetCell, true);
                } else if (!targetElement) {
                    // 移动到空格子
                    this.moveElement(this.draggedCell, targetCell);
                }
            } else if (this.isOverBattlefield(e.clientY)) {
                // 拖到战场，使用元素
                this.useElementOnBattlefield(this.draggedElement, this.draggedCell);
            }
            
            // 清除拖拽标记
            this.draggedCell.classList.remove('dragging');
            this.clearMergeTargets();
            this.removeDragPreview();
        }
        
        this.draggedElement = null;
        this.draggedCell = null;
        this.isDragging = false;
        
        e.preventDefault();
    }
    
    // 检查合成目标
    checkMergeTarget(e) {
        this.clearMergeTargets();
        
        const targetCell = this.getCellAtPosition(e.clientX, e.clientY);
        if (!targetCell || targetCell === this.draggedCell) return;
        
        const targetElement = this.getElementAtCell(targetCell);
        if (targetElement && this.draggedElement.canMergeWith(targetElement)) {
            targetCell.classList.add('merge-target');
        }
    }
    
    // 清除合成目标标记
    clearMergeTargets() {
        document.querySelectorAll('.merge-target').forEach(cell => {
            cell.classList.remove('merge-target');
        });
    }
    
    // 清除合成目标标记
    clearMergeTargets() {
        document.querySelectorAll('.merge-target').forEach(cell => {
            cell.classList.remove('merge-target');
        });
    }
    
    // 创建拖拽预览
    createDragPreview(x, y) {
        this.dragPreview = document.createElement('div');
        this.dragPreview.className = 'drag-preview';
        this.dragPreview.style.position = 'fixed';
        this.dragPreview.style.pointerEvents = 'none';
        this.dragPreview.style.zIndex = '1000';
        this.dragPreview.style.transform = 'translate(-50%, -50%) scale(1.2)';
        this.dragPreview.style.transition = 'none';
        
        // 复制元素样式
        const elementDiv = document.createElement('div');
        elementDiv.className = `element ${this.draggedElement.type}`;
        elementDiv.textContent = this.draggedElement.getIcon();
        elementDiv.style.width = '50px';
        elementDiv.style.height = '50px';
        elementDiv.style.fontSize = '32px';
        elementDiv.style.display = 'flex';
        elementDiv.style.alignItems = 'center';
        elementDiv.style.justifyContent = 'center';
        elementDiv.style.borderRadius = '8px';
        elementDiv.style.boxShadow = '0 4px 12px rgba(0,0,0,0.3)';
        
        const starDiv = document.createElement('div');
        starDiv.className = 'element-star';
        starDiv.textContent = this.draggedElement.getStarDisplay();
        
        elementDiv.appendChild(starDiv);
        this.dragPreview.appendChild(elementDiv);
        document.body.appendChild(this.dragPreview);
        
        this.updateDragPreview(x, y);
    }
    
    // 更新拖拽预览位置
    updateDragPreview(x, y) {
        if (!this.dragPreview) return;
        this.dragPreview.style.left = x + 'px';
        this.dragPreview.style.top = y + 'px';
    }
    
    // 移除拖拽预览
    removeDragPreview() {
        if (this.dragPreview) {
            this.dragPreview.remove();
            this.dragPreview = null;
        }
    }
    
    // 检查是否在战场上方
    checkBattlefieldDrop(e) {
        // 这里可以添加视觉反馈
    }
    
    // 是否在战场上
    isOverBattlefield(y) {
        const gridRect = this.container.getBoundingClientRect();
        return y < gridRect.top;
    }
    
    // 获取位置处的格子
    getCellAtPosition(x, y) {
        const elements = document.elementsFromPoint(x, y);
        for (const el of elements) {
            if (el.classList.contains('grid-cell')) {
                return el;
            }
        }
        return null;
    }
    
    // 获取格子中的元素
    getElementAtCell(cell) {
        const row = parseInt(cell.dataset.row);
        const col = parseInt(cell.dataset.col);
        
        return this.elements.find(e => 
            e.gridPos && e.gridPos.row === row && e.gridPos.col === col
        );
    }
    
    // 移动元素到空格子
    moveElement(fromCell, toCell) {
        const element = this.getElementAtCell(fromCell);
        if (!element) return;
        
        // 更新元素位置
        const toRow = parseInt(toCell.dataset.row);
        const toCol = parseInt(toCell.dataset.col);
        element.gridPos = { row: toRow, col: toCol };
        
        // 更新UI
        this.renderCell(fromCell, null);
        this.renderCell(toCell, element);
    }
    
    // 合成元素
    mergeElements(cell1, cell2, placeAtTarget = true) {
        const element1 = this.getElementAtCell(cell1);
        const element2 = this.getElementAtCell(cell2);
            
        if (!element1 || !element2) return;
            
        const merged = element1.merge(element2);
        if (!merged) return;
            
        // 添加能量：星级之和 × 10（例如两个 1 星=20，两个 2 星=40，两个 3 星=60）
        const energyGain = (element1.star + element2.star) * 10;
        const energyFull = this.game.elementEnergy.addEnergy(element1.type, energyGain);
        console.log(`${element1.name} 合成，获得 ${energyGain} 点能量，当前能量：${this.game.elementEnergy.getEnergy(element1.type)}/${this.game.elementEnergy.maxEnergy}`);
        
        // 触发元素技能（临时效果）
        console.log(`触发元素技能：${element1.getSkillName()}！`);
        this.game.createElementSkillEffect(element1.type);
        
        // 移除旧元素
        this.removeElement(element1);
        this.removeElement(element2);
            
        // 清空两个格子
        this.renderCell(cell1, null);
        this.renderCell(cell2, null);
            
        // 检查是否为满星元素
        if (merged.isMaxStar()) {
            // 满星元素：召唤英雄
            console.log(`合成了满星${element1.name}元素！召唤英雄！`);
                
            // 触发游戏逻辑（会召唤英雄）
            this.game.onElementMerged(merged);
        } else {
            // 非满星元素：放置到目标位置
            const targetCell = placeAtTarget ? cell2 : cell1;
            const row = parseInt(targetCell.dataset.row);
            const col = parseInt(targetCell.dataset.col);
            merged.gridPos = { row, col };
            this.elements.push(merged);
                
            // 更新 UI
            this.renderCell(targetCell, merged);
                
            // 触发逻辑
            this.game.onElementMerged(merged);
        }
        
        // 如果能量满了，触发强化选择
        if (energyFull) {
            this.game.showUpgradeSelection(element1.type);
        }
    }
    
    // 在战场上使用元素
    useElementOnBattlefield(element, cell) {
        // 移除元素
        this.removeElement(element);
        this.renderCell(cell, null);
        
        // 触发游戏逻辑
        this.game.onElementUsed(element);
    }
    
    // 移除元素
    removeElement(element) {
        const index = this.elements.indexOf(element);
        if (index > -1) {
            this.elements.splice(index, 1);
        }
    }
    
    // 渲染格子
    renderCell(cell, element) {
        cell.innerHTML = '';
        
        if (element) {
            cell.classList.remove('empty');
            
            const elementDiv = document.createElement('div');
            elementDiv.className = `element ${element.type}`;
            elementDiv.textContent = element.getIcon();
            
            // 所有元素都显示彩色背景（不再根据星级区分）
            const bgColor = bgColors[element.type] || '#666';
            
            elementDiv.style.cssText = `
                width: 100%;
                height: 100%;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 42px;
                border-radius: 12px;
                box-shadow: 0 4px 12px rgba(0,0,0,0.4);
                background: ${bgColor};
                position: relative;
                transition: all 0.2s ease;
            `;
            
            const starDiv = document.createElement('div');
            starDiv.className = 'element-star';
            starDiv.textContent = element.getStarDisplay();
            
            elementDiv.appendChild(starDiv);
            cell.appendChild(elementDiv);
        } else {
            cell.classList.add('empty');
        }
    }
    
    // 添加随机元素（只生成1星）
    addRandomElement() {
        // 找到空格子
        const emptyCells = [];
        this.rows.forEach((row, rowIndex) => {
            row.forEach((cell, colIndex) => {
                if (cell.classList.contains('empty')) {
                    emptyCells.push({ cell, row: rowIndex, col: colIndex });
                }
            });
        });
        
        if (emptyCells.length === 0) {
            console.warn('没有空格子，无法生成新元素');
            return;
        }
        
        // 随机选择一个空格子
        const { cell, row, col } = Utils.randomChoice(emptyCells);
                
        // 创建随机元素（只生成 1 星，从新 6 元素中随机）
        const types = [
            ElementType.FLAME,
            ElementType.ICE,
            ElementType.LIGHTNING,
            ElementType.WIND,
            ElementType.ROCK,
            ElementType.SHADOW
        ];
        const type = Utils.randomChoice(types);
        const star = 1; // 只生成 1 星元素
                
        const element = new Element(type, star);
        element.gridPos = { row, col };
        this.elements.push(element);
                
        // 渲染
        this.renderCell(cell, element);
    }
    
    
    // 获取空格子数量
    getEmptyCellCount() {
        let count = 0;
        this.rows.forEach(row => {
            row.forEach(cell => {
                if (cell.classList.contains('empty')) count++;
            });
        });
        return count;
    }
    
    // 获取一个空格子
    getEmptyCell() {
        const emptyCells = [];
        this.rows.forEach((row, rowIndex) => {
            row.forEach((cell, colIndex) => {
                if (cell.classList.contains('empty')) {
                    emptyCells.push({ cell, row: rowIndex, col: colIndex });
                }
            });
        });
        
        if (emptyCells.length === 0) {
            return null; // 没有空格子
        }
        
        // 返回第一个空格子
        return emptyCells[0];
    }
}
