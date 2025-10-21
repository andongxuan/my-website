// 食堂菜单系统 - 管理后台 API版本

class AdminPanel {
    constructor() {
        this.menuData = {};
        this.reviewsData = [];
        this.suggestionsData = [];
        this.currentDate = this.getToday();
        this.currentMealType = 'breakfast';
        this.token = localStorage.getItem('adminToken');
        this.imageBase64 = null;
        
        // 分页相关属性
        this.reviewsCurrentPage = 1;
        this.suggestionsCurrentPage = 1;
        this.itemsPerPage = 5;
    }

    // 工具方法 - 使用时区安全的日期格式化
    getToday() {
        const now = new Date();
        return now.getFullYear() + '-' + 
               String(now.getMonth() + 1).padStart(2, '0') + '-' + 
               String(now.getDate()).padStart(2, '0');
    }

    formatDateTime(dateString) {
        const date = new Date(dateString);
        return date.toLocaleString('zh-CN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    // API请求封装
    async apiRequest(endpoint, options = {}) {
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };

        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }

        try {
            const response = await fetch(`/api${endpoint}`, {
                headers,
                ...options
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || '请求失败');
            }

            return await response.json();
        } catch (error) {
            console.error('API请求失败:', error);
            throw error;
        }
    }

    // 检查登录状态
    checkAuth() {
        if (!this.token) {
            window.location.href = 'login.html';
            return false;
        }
        return true;
    }

    // 初始化
    async init() {
        if (!this.checkAuth()) return;

        try {
            await this.loadData();
            this.setupEventListeners();
            this.updateDashboard();
            this.loadCurrentMenu();
            this.loadReviews();
            this.loadSuggestions();
        } catch (error) {
            console.error('初始化失败:', error);
            this.showError('初始化失败：' + error.message);
        }
    }

    // 加载数据
    async loadData() {
        try {
            const [menuData, reviewsData, suggestionsData] = await Promise.all([
                this.apiRequest('/menus'),
                this.apiRequest('/reviews'),
                this.apiRequest('/suggestions')
            ]);

            this.menuData = menuData;
            this.reviewsData = reviewsData;
            this.suggestionsData = suggestionsData;

            console.log('数据加载完成:', {
                menus: Object.keys(this.menuData).length,
                reviews: this.reviewsData.length,
                suggestions: this.suggestionsData.length
            });
        } catch (error) {
            console.error('数据加载失败:', error);
            throw error;
        }
    }


    // 设置事件监听器
    setupEventListeners() {
        // 侧边栏导航链接
        document.querySelectorAll('[data-tab]').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const tabName = e.target.getAttribute('data-tab');
                this.switchTab(tabName);
            });
        });

        // 日期选择
        const dateInput = document.getElementById('menu-date');
        if (dateInput) {
            dateInput.value = this.currentDate;
            dateInput.addEventListener('change', (e) => {
                this.currentDate = e.target.value;
                this.loadCurrentMenu();
            });
        }

        // 餐次选择
        const mealTypeSelect = document.getElementById('meal-type');
        if (mealTypeSelect) {
            mealTypeSelect.addEventListener('change', (e) => {
                this.currentMealType = e.target.value;
                this.loadCurrentMenu();
            });
        }

        // 添加菜品表单
        const addDishForm = document.getElementById('add-dish-form');
        if (addDishForm) {
            addDishForm.addEventListener('submit', (e) => this.addDish(e));
        }

        // 图片上传
        const imageInput = document.getElementById('dish-image');
        if (imageInput) {
            imageInput.addEventListener('change', (e) => this.handleImageUpload(e));
        }

        // 标签页切换
        document.querySelectorAll('[data-bs-toggle="tab"]').forEach(tab => {
            tab.addEventListener('shown.bs.tab', (e) => {
                const targetId = e.target.getAttribute('data-bs-target');
                if (targetId === '#reviews') {
                    this.loadReviews();
                } else if (targetId === '#suggestions') {
                    this.loadSuggestions();
                }
            });
        });

        // 退出登录
        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => this.logout());
        }
    }

    // 切换标签页
    switchTab(tabName) {
        console.log('切换到标签页:', tabName);
        
        // 隐藏所有标签页内容
        document.querySelectorAll('.tab-content').forEach(tab => {
            tab.style.display = 'none';
        });
        
        // 移除所有导航链接的active类
        document.querySelectorAll('[data-tab]').forEach(link => {
            link.classList.remove('active');
        });
        
        // 显示目标标签页
        const targetTab = document.getElementById(tabName);
        if (targetTab) {
            targetTab.style.display = 'block';
        }
        
        // 添加active类到点击的导航链接
        const activeLink = document.querySelector(`[data-tab="${tabName}"]`);
        if (activeLink) {
            activeLink.classList.add('active');
        }
        
        // 根据标签页加载相应数据
        switch (tabName) {
            case 'dashboard':
                this.updateDashboard();
                break;
            case 'menu-management':
                this.loadCurrentMenu();
                break;
            case 'reviews':
                this.loadReviews();
                break;
            case 'suggestions':
                this.loadSuggestions();
                break;
            case 'statistics':
                this.loadStatistics();
                break;
        }
    }

    // 更新仪表盘
    async updateDashboard() {
        try {
            const stats = await this.apiRequest('/stats');
            
            // 计算平均评分
            const avgRating = this.reviewsData.length > 0 ? 
                (this.reviewsData.reduce((sum, review) => sum + review.rating, 0) / this.reviewsData.length).toFixed(1) : 
                '0.0';
            
            const elements = {
                'total-dishes': stats.totalDishes || 0,
                'total-reviews': stats.totalReviews || 0,
                'pending-suggestions': stats.pendingSuggestions || 0,
                'avg-rating': avgRating
            };

            Object.entries(elements).forEach(([id, value]) => {
                const element = document.getElementById(id);
                if (element) {
                    element.textContent = value;
                    console.log(`✅ 更新 ${id}: ${value}`);
                } else {
                    console.warn(`❌ 未找到元素: ${id}`);
                }
            });

            // 更新最近评价显示
            this.displayRecentReviews();

            console.log('仪表盘数据更新完成:', stats);
        } catch (error) {
            console.error('更新仪表盘失败:', error);
            this.showError('仪表盘数据加载失败：' + error.message);
        }
    }

    // 加载当前菜单
    loadCurrentMenu() {
        const container = document.getElementById('current-menu-list');
        if (!container) return;

        const dayMenu = this.menuData[this.currentDate];
        if (!dayMenu || !dayMenu[this.currentMealType]) {
            container.innerHTML = '<p class="text-muted">暂无菜品</p>';
            return;
        }

        const dishes = dayMenu[this.currentMealType];
        
        if (dishes.length === 0) {
            container.innerHTML = '<p class="text-muted">暂无菜品</p>';
            return;
        }

        const html = dishes.map((dish, index) => {
            const tags = dish.tags ? dish.tags.map(tag => 
                `<span class="badge bg-secondary me-1">${tag}</span>`
            ).join('') : '';
            
            const imageIcon = dish.image ? '<i class="fas fa-image text-info ms-1" title="有图片"></i>' : '';
            const priceDisplay = dish.price ? `<span class="text-primary fw-bold">¥${dish.price}</span>` : '';
            
            return `
                <div class="border rounded p-3 mb-2">
                    <div class="d-flex justify-content-between align-items-start">
                        <div>
                            <h6 class="mb-1">${dish.name}${imageIcon}</h6>
                            <p class="mb-1 text-muted">${dish.description || ''}</p>
                            <div class="mb-2">${tags}</div>
                            ${priceDisplay}
                        </div>
                        <div class="d-flex">
                            <div class="btn-group me-2">
                                <button class="btn btn-sm btn-outline-secondary" onclick="adminPanel.moveDish(${dish.id}, 'up')" ${index === 0 ? 'disabled' : ''} title="上移">
                                    <i class="fas fa-arrow-up"></i>
                                </button>
                                <button class="btn btn-sm btn-outline-secondary" onclick="adminPanel.moveDish(${dish.id}, 'down')" ${index === dishes.length - 1 ? 'disabled' : ''} title="下移">
                                    <i class="fas fa-arrow-down"></i>
                                </button>
                            </div>
                            <button class="btn btn-sm btn-outline-danger" onclick="adminPanel.removeDish(${dish.id})">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = html;
        console.log(`显示${this.currentDate} ${this.currentMealType}的${dishes.length}个菜品`);
    }

    // 添加菜品
    async addDish(e) {
        e.preventDefault();

        const form = e.target;
        const formData = new FormData(form);

        const dishData = {
            date: this.currentDate,
            mealType: this.currentMealType,
            name: document.getElementById('dish-name').value,
            description: document.getElementById('dish-description').value,
            price: document.getElementById('dish-price').value || null,
            tags: document.getElementById('dish-tags').value ? document.getElementById('dish-tags').value.split(',').map(t => t.trim()).filter(t => t) : [],
            image: this.imageBase64 || null
        };

        if (!dishData.name) {
            this.showError('请填写菜品名称');
            return;
        }

        try {
            await this.apiRequest('/menus', {
                method: 'POST',
                body: JSON.stringify(dishData)
            });

            this.showSuccess('菜品添加成功！');
            form.reset();
            
            // 清除图片预览
            const preview = document.getElementById('image-preview');
            if (preview) preview.style.display = 'none';

            // 刷新数据
            await this.loadData();
            this.loadCurrentMenu();
            this.updateDashboard();

        } catch (error) {
            this.showError('添加菜品失败：' + error.message);
        }
    }

    // 移动菜品
    async moveDish(dishId, direction) {
        try {
            await this.apiRequest(`/menus/${this.currentDate}/${this.currentMealType}/reorder`, {
                method: 'PUT',
                body: JSON.stringify({ dishId, direction })
            });

            this.showSuccess(`菜品已${direction === 'up' ? '上移' : '下移'}`);
            
            // 刷新数据
            await this.loadData();
            this.loadCurrentMenu();

        } catch (error) {
            this.showError('移动菜品失败：' + error.message);
        }
    }

    // 删除菜品
    async removeDish(dishId) {
        if (!confirm('确定要删除这个菜品吗？')) return;

        try {
            await this.apiRequest(`/menus/${this.currentDate}/${this.currentMealType}/${dishId}`, {
                method: 'DELETE'
            });

            this.showSuccess('菜品删除成功！');
            
            // 刷新数据
            await this.loadData();
            this.loadCurrentMenu();
            this.updateDashboard();

        } catch (error) {
            this.showError('删除菜品失败：' + error.message);
        }
    }

    // 处理图片上传
    async handleImageUpload(e) {
        const file = e.target.files[0];
        if (!file) return;

        // 检查文件类型
        if (!file.type.startsWith('image/')) {
            this.showError('请选择图片文件');
            return;
        }

        // 检查文件大小 (5MB)
        if (file.size > 5 * 1024 * 1024) {
            this.showError('图片文件不能超过5MB');
            return;
        }

        try {
            // 显示预览
            this.showImagePreview(file);

            // 上传图片
            const formData = new FormData();
            formData.append('image', file);

            const result = await this.uploadImage(formData);
            
            // 设置图片URL到隐藏字段
            const imageUrlInput = document.getElementById('image-url');
            if (imageUrlInput) {
                imageUrlInput.value = result.url;
            }

            this.showSuccess('图片上传成功！');

        } catch (error) {
            this.showError('图片上传失败：' + error.message);
        }
    }

    // 上传图片到服务器
    async uploadImage(formData) {
        const response = await fetch('/api/upload', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.token}`
            },
            body: formData
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || '上传失败');
        }

        return await response.json();
    }

    // 显示图片预览
    showImagePreview(file) {
        const preview = document.getElementById('image-preview');
        const previewImg = document.getElementById('preview-img');
        
        if (preview && previewImg) {
            const reader = new FileReader();
            reader.onload = function(e) {
                previewImg.src = e.target.result;
                preview.style.display = 'block';
            };
            reader.readAsDataURL(file);
        }
    }

    // 显示仪表盘的最近评价（前5条）
    displayRecentReviews() {
        const container = document.getElementById('recent-reviews');
        if (!container) {
            console.warn('❌ 未找到最近评价容器: recent-reviews');
            return;
        }

        if (this.reviewsData.length === 0) {
            container.innerHTML = '<p class="text-muted">暂无评价数据</p>';
            return;
        }

        // 显示最新的5条评价
        const recentReviews = this.reviewsData.slice(0, 5);
        
        const html = recentReviews.map(review => `
            <div class="border rounded p-2 mb-2">
                <div class="d-flex justify-content-between align-items-start">
                    <div class="flex-grow-1">
                        <h6 class="mb-1">${review.dish_name}</h6>
                        <div class="rating mb-1">
                            ${this.generateStarRating(review.rating)}
                        </div>
                        <p class="mb-1 small">${review.content || '无评价内容'}</p>
                        <small class="text-muted">— ${review.author}</small>
                    </div>
                    <small class="text-muted">${this.formatDateTime(review.created_at)}</small>
                </div>
            </div>
        `).join('');

        container.innerHTML = html;
        console.log(`✅ 显示了 ${recentReviews.length} 条最近评价`);
    }

    // 加载评价列表
    loadReviews() {
        const container = document.getElementById('reviews-list');
        if (!container) return;

        if (this.reviewsData.length === 0) {
            container.innerHTML = '<p class="text-muted">暂无评价</p>';
            return;
        }

        // 计算分页
        const totalPages = Math.ceil(this.reviewsData.length / this.itemsPerPage);
        const startIndex = (this.reviewsCurrentPage - 1) * this.itemsPerPage;
        const endIndex = startIndex + this.itemsPerPage;
        const currentReviews = this.reviewsData.slice(startIndex, endIndex);

        // 生成评价HTML
        const reviewsHtml = currentReviews.map(review => `
            <div class="border rounded p-3 mb-2">
                <div class="d-flex justify-content-between align-items-start">
                    <div>
                        <h6 class="mb-1">${review.dish_name}</h6>
                        <div class="rating mb-1">
                            ${this.generateStarRating(review.rating)}
                        </div>
                        <p class="mb-1">${review.content || '无评价内容'}</p>
                        <small class="text-muted">— ${review.author} · ${this.formatDateTime(review.created_at)}</small>
                    </div>
                    <button class="btn btn-sm btn-outline-danger" onclick="adminPanel.deleteReview(${review.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');

        // 生成分页控件
        const paginationHtml = this.generatePagination(this.reviewsCurrentPage, totalPages, 'reviews');

        container.innerHTML = reviewsHtml + paginationHtml;
    }

    // 删除评价
    async deleteReview(reviewId) {
        if (!confirm('确定要删除这条评价吗？')) return;

        try {
            await this.apiRequest(`/reviews/${reviewId}`, {
                method: 'DELETE'
            });

            this.showSuccess('评价删除成功！');
            
            // 刷新数据
            await this.loadData();
            this.loadReviews();
            this.updateDashboard();

        } catch (error) {
            this.showError('删除评价失败：' + error.message);
        }
    }

    // 加载建议列表
    loadSuggestions() {
        const container = document.getElementById('suggestions-list');
        if (!container) return;

        if (this.suggestionsData.length === 0) {
            container.innerHTML = '<p class="text-muted">暂无建议</p>';
            return;
        }

        // 计算分页
        const totalPages = Math.ceil(this.suggestionsData.length / this.itemsPerPage);
        const startIndex = (this.suggestionsCurrentPage - 1) * this.itemsPerPage;
        const endIndex = startIndex + this.itemsPerPage;
        const currentSuggestions = this.suggestionsData.slice(startIndex, endIndex);

        // 生成建议HTML
        const suggestionsHtml = currentSuggestions.map(suggestion => `
            <div class="border rounded p-3 mb-2">
                <div class="d-flex justify-content-between align-items-start">
                    <div class="flex-grow-1">
                        <div class="d-flex align-items-center mb-2">
                            <span class="badge ${this.getStatusBadgeClass(suggestion.status)} me-2">
                                ${this.getStatusText(suggestion.status)}
                            </span>
                            <small class="text-muted">${this.formatDateTime(suggestion.created_at)}</small>
                        </div>
                        <p class="mb-1">${suggestion.content}</p>
                        <small class="text-muted">— ${suggestion.author}</small>
                        ${suggestion.admin_reply ? `<div class="mt-2 p-2 bg-light rounded"><strong>管理员回复：</strong>${suggestion.admin_reply}</div>` : ''}
                    </div>
                    <div class="d-flex">
                        <div class="btn-group me-2">
                            <button class="btn btn-sm btn-outline-success" onclick="adminPanel.updateSuggestionStatus(${suggestion.id}, 'approved')" ${suggestion.status === 'approved' ? 'disabled' : ''}>
                                <i class="fas fa-check"></i>
                            </button>
                            <button class="btn btn-sm btn-outline-warning" onclick="adminPanel.updateSuggestionStatus(${suggestion.id}, 'pending')" ${suggestion.status === 'pending' ? 'disabled' : ''}>
                                <i class="fas fa-clock"></i>
                            </button>
                            <button class="btn btn-sm btn-outline-secondary" onclick="adminPanel.updateSuggestionStatus(${suggestion.id}, 'rejected')" ${suggestion.status === 'rejected' ? 'disabled' : ''}>
                                <i class="fas fa-times"></i>
                            </button>
                        </div>
                        <button class="btn btn-sm btn-outline-danger" onclick="adminPanel.deleteSuggestion(${suggestion.id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `).join('');

        // 生成分页控件
        const paginationHtml = this.generatePagination(this.suggestionsCurrentPage, totalPages, 'suggestions');

        container.innerHTML = suggestionsHtml + paginationHtml;
    }

    // 更新建议状态
    async updateSuggestionStatus(suggestionId, status) {
        let adminReply = '';
        if (status !== 'pending') {
            adminReply = prompt('请输入管理员回复（可选）：') || '';
        }

        try {
            await this.apiRequest(`/suggestions/${suggestionId}`, {
                method: 'PUT',
                body: JSON.stringify({ status, admin_reply: adminReply })
            });

            this.showSuccess('建议状态更新成功！');
            
            // 刷新数据
            await this.loadData();
            this.loadSuggestions();
            this.updateDashboard();

        } catch (error) {
            this.showError('更新建议状态失败：' + error.message);
        }
    }

    // 删除建议
    async deleteSuggestion(suggestionId) {
        if (!confirm('确定要删除这条建议吗？')) return;

        try {
            await this.apiRequest(`/suggestions/${suggestionId}`, {
                method: 'DELETE'
            });

            this.showSuccess('建议删除成功！');
            
            // 刷新数据
            await this.loadData();
            this.loadSuggestions();
            this.updateDashboard();

        } catch (error) {
            this.showError('删除建议失败：' + error.message);
        }
    }

    // 生成星级评分HTML
    generateStarRating(rating) {
        let stars = '';
        for (let i = 1; i <= 5; i++) {
            if (i <= rating) {
                stars += '<i class="fas fa-star text-warning"></i>';
            } else {
                stars += '<i class="far fa-star text-warning"></i>';
            }
        }
        return stars;
    }

    // 获取状态徽章样式
    getStatusBadgeClass(status) {
        const classes = {
            'pending': 'bg-warning',
            'approved': 'bg-success',
            'rejected': 'bg-danger'
        };
        return classes[status] || 'bg-secondary';
    }

    // 获取状态文本
    getStatusText(status) {
        const texts = {
            'pending': '待处理',
            'approved': '已批准',
            'rejected': '已拒绝'
        };
        return texts[status] || status;
    }

    // 加载统计数据
    async loadStatistics() {
        try {
            console.log('📊 开始加载统计数据...');
            
            // 并行加载热门菜品和评价趋势数据
            const [popularDishes, reviewTrends] = await Promise.all([
                this.apiRequest('/stats/popular-dishes'),
                this.apiRequest('/stats/review-trends')
            ]);
            
            console.log('🍽️ 热门菜品数据:', popularDishes);
            console.log('📈 评价趋势数据:', reviewTrends);
            
            // 绘制热门菜品图表
            this.renderPopularDishesChart(popularDishes);
            
            // 绘制评价趋势图表
            this.renderReviewTrendsChart(reviewTrends);
            
            console.log('✅ 统计图表渲染完成');
        } catch (error) {
            console.error('❌ 加载统计数据失败:', error);
            this.showError('统计数据加载失败：' + error.message);
        }
    }

    // 渲染热门菜品排行图表
    renderPopularDishesChart(data) {
        const container = document.getElementById('popular-dishes');
        if (!container) {
            console.warn('❌ 未找到热门菜品容器');
            return;
        }

        if (!data || data.length === 0) {
            container.innerHTML = '<p class="text-muted text-center">暂无数据</p>';
            return;
        }

        // 创建图表容器
        container.innerHTML = '<canvas id="popular-dishes-chart" width="400" height="300"></canvas>';
        
        const canvas = document.getElementById('popular-dishes-chart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        
        // 准备图表数据
        const labels = data.map(dish => dish.name);
        const reviewCounts = data.map(dish => dish.totalReviews);
        const ratings = data.map(dish => dish.averageRating.toFixed(1));

        // 创建柱状图
        new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: '评价数量',
                    data: reviewCounts,
                    backgroundColor: 'rgba(54, 162, 235, 0.6)',
                    borderColor: 'rgba(54, 162, 235, 1)',
                    borderWidth: 1,
                    yAxisID: 'y'
                }, {
                    label: '平均评分',
                    data: ratings,
                    type: 'line',
                    borderColor: 'rgba(255, 99, 132, 1)',
                    backgroundColor: 'rgba(255, 99, 132, 0.2)',
                    yAxisID: 'y1'
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    title: {
                        display: true,
                        text: '热门菜品排行 (按评价数量)'
                    },
                    legend: {
                        display: true
                    }
                },
                scales: {
                    x: {
                        display: true,
                        title: {
                            display: true,
                            text: '菜品名称'
                        }
                    },
                    y: {
                        type: 'linear',
                        display: true,
                        position: 'left',
                        title: {
                            display: true,
                            text: '评价数量'
                        },
                        beginAtZero: true
                    },
                    y1: {
                        type: 'linear',
                        display: true,
                        position: 'right',
                        title: {
                            display: true,
                            text: '平均评分'
                        },
                        min: 0,
                        max: 5,
                        grid: {
                            drawOnChartArea: false,
                        },
                    }
                }
            }
        });

        console.log('✅ 热门菜品图表渲染完成');
    }

    // 渲染评价趋势图表
    renderReviewTrendsChart(data) {
        const container = document.getElementById('rating-trend');
        if (!container) {
            console.warn('❌ 未找到评价趋势容器');
            return;
        }

        if (!data || data.length === 0) {
            container.innerHTML = '<p class="text-muted text-center">暂无数据</p>';
            return;
        }

        // 创建图表容器
        container.innerHTML = '<canvas id="rating-trend-chart" width="400" height="300"></canvas>';
        
        const canvas = document.getElementById('rating-trend-chart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        
        // 准备图表数据
        const labels = data.map(item => {
            const date = new Date(item.date);
            return `${date.getMonth() + 1}/${date.getDate()}`;
        });
        const reviewCounts = data.map(item => item.reviewCount);
        const averageRatings = data.map(item => item.averageRating.toFixed(1));

        // 创建折线图
        new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: '评价数量',
                    data: reviewCounts,
                    borderColor: 'rgba(75, 192, 192, 1)',
                    backgroundColor: 'rgba(75, 192, 192, 0.2)',
                    yAxisID: 'y',
                    tension: 0.1
                }, {
                    label: '平均评分',
                    data: averageRatings,
                    borderColor: 'rgba(255, 159, 64, 1)',
                    backgroundColor: 'rgba(255, 159, 64, 0.2)',
                    yAxisID: 'y1',
                    tension: 0.1
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    title: {
                        display: true,
                        text: '评价趋势 (最近30天)'
                    },
                    legend: {
                        display: true
                    }
                },
                scales: {
                    x: {
                        display: true,
                        title: {
                            display: true,
                            text: '日期'
                        }
                    },
                    y: {
                        type: 'linear',
                        display: true,
                        position: 'left',
                        title: {
                            display: true,
                            text: '评价数量'
                        },
                        beginAtZero: true
                    },
                    y1: {
                        type: 'linear',
                        display: true,
                        position: 'right',
                        title: {
                            display: true,
                            text: '平均评分'
                        },
                        min: 0,
                        max: 5,
                        grid: {
                            drawOnChartArea: false,
                        },
                    }
                }
            }
        });

        console.log('✅ 评价趋势图表渲染完成');
    }

    // 生成分页控件HTML
    generatePagination(currentPage, totalPages, type) {
        if (totalPages <= 1) return '';
        
        const prevDisabled = currentPage <= 1 ? 'disabled' : '';
        const nextDisabled = currentPage >= totalPages ? 'disabled' : '';
        
        return `
            <div class="pagination-controls mt-3 d-flex justify-content-between align-items-center">
                <div class="pagination-info">
                    <small class="text-muted">第 ${currentPage} 页，共 ${totalPages} 页</small>
                </div>
                <div class="pagination-buttons">
                    <button class="btn btn-sm btn-outline-secondary me-2 ${prevDisabled}" 
                            onclick="adminPanel.changePage('${type}', ${currentPage - 1})" ${prevDisabled}>
                        <i class="fas fa-chevron-left"></i> 上一页
                    </button>
                    <button class="btn btn-sm btn-outline-secondary ${nextDisabled}" 
                            onclick="adminPanel.changePage('${type}', ${currentPage + 1})" ${nextDisabled}>
                        下一页 <i class="fas fa-chevron-right"></i>
                    </button>
                </div>
            </div>
        `;
    }

    // 切换页面
    changePage(type, page) {
        if (type === 'reviews') {
            const totalPages = Math.ceil(this.reviewsData.length / this.itemsPerPage);
            if (page < 1 || page > totalPages) return;
            
            this.reviewsCurrentPage = page;
            this.loadReviews();
        } else if (type === 'suggestions') {
            const totalPages = Math.ceil(this.suggestionsData.length / this.itemsPerPage);
            if (page < 1 || page > totalPages) return;
            
            this.suggestionsCurrentPage = page;
            this.loadSuggestions();
        }
    }

    // 处理图片上传
    handleImageUpload(e) {
        const file = e.target.files[0];
        if (!file) {
            this.imageBase64 = null;
            return;
        }

        // 验证文件类型
        if (!file.type.startsWith('image/')) {
            this.showError('请选择图片文件');
            e.target.value = '';
            return;
        }

        // 验证文件大小 (2MB)
        if (file.size > 2 * 1024 * 1024) {
            this.showError('图片大小不能超过2MB');
            e.target.value = '';
            return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
            this.imageBase64 = event.target.result;
            this.showImagePreview(event.target.result);
        };
        reader.readAsDataURL(file);
    }

    // 显示图片预览
    showImagePreview(imageSrc) {
        const preview = document.getElementById('image-preview');
        const previewImg = document.getElementById('preview-img');
        
        if (preview && previewImg) {
            previewImg.src = imageSrc;
            preview.style.display = 'block';
            
            // 移除图片按钮
            const removeBtn = document.getElementById('remove-image');
            if (removeBtn) {
                removeBtn.onclick = () => {
                    this.imageBase64 = null;
                    preview.style.display = 'none';
                    document.getElementById('dish-image').value = '';
                };
            }
        }
    }

    // 退出登录
    logout() {
        if (confirm('确定要退出登录吗？')) {
            localStorage.removeItem('adminToken');
            window.location.href = 'login.html';
        }
    }

    // 显示成功消息
    showSuccess(message) {
        this.showToast(message, 'success');
    }

    // 显示错误消息
    showError(message) {
        this.showToast(message, 'error');
    }

    // 显示提示消息
    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast-message toast-${type}`;
        toast.textContent = message;
        
        Object.assign(toast.style, {
            position: 'fixed',
            top: '20px',
            right: '20px',
            padding: '12px 20px',
            borderRadius: '4px',
            color: 'white',
            fontWeight: '500',
            zIndex: '9999',
            opacity: '0',
            transform: 'translateX(100%)',
            transition: 'all 0.3s ease'
        });
        
        if (type === 'success') {
            toast.style.backgroundColor = '#28a745';
        } else if (type === 'error') {
            toast.style.backgroundColor = '#dc3545';
        } else {
            toast.style.backgroundColor = '#17a2b8';
        }
        
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.style.opacity = '1';
            toast.style.transform = 'translateX(0)';
        }, 100);
        
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (document.body.contains(toast)) {
                    document.body.removeChild(toast);
                }
            }, 300);
        }, 3000);
    }
}

// 初始化管理面板
const adminPanel = new AdminPanel();

document.addEventListener('DOMContentLoaded', function() {
    adminPanel.init();
});

// 导出供全局使用
window.adminPanel = adminPanel;
