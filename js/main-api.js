// 食堂菜单系统 - 主页 API版本
let menuData = {};
let reviewsData = [];
let suggestionsData = [];

// 分页相关变量
let reviewsCurrentPage = 1;
let suggestionsCurrentPage = 1;
const itemsPerPage = 5;

// API基础URL
const API_BASE = '/api';

// 工具函数 - 使用更可靠的日期格式化，避免时区问题
function formatDate(date) {
    return date.getFullYear() + '-' + 
           String(date.getMonth() + 1).padStart(2, '0') + '-' + 
           String(date.getDate()).padStart(2, '0');
}

function getToday() {
    return formatDate(new Date());
}

// API请求封装
async function apiRequest(endpoint, options = {}) {
    try {
        const response = await fetch(`${API_BASE}${endpoint}`, {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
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

// 页面初始化
document.addEventListener('DOMContentLoaded', function() {
    initializePage();
});

async function initializePage() {
    try {
        console.log('🚀 开始初始化页面...');
        
        // 先加载数据
        await loadData();
        console.log('✅ 数据加载完成');
        
        // 然后设置事件监听器
        setupEventListeners();
        console.log('✅ 事件监听器设置完成');
        
        // 最后显示内容（此时数据已加载）
        displayTodayMenu();
        displayReviews();
        displaySuggestions();
        
        console.log('✅ 页面初始化完成');
    } catch (error) {
        console.error('页面初始化失败:', error);
        showError('页面加载失败，请刷新重试');
    }
}

// 加载所有数据
async function loadData() {
    try {
        await Promise.all([
            loadMenuData(),
            loadReviewsData(),
            loadSuggestionsData()
        ]);
    } catch (error) {
        console.error('数据加载失败:', error);
        throw error;
    }
}

// 加载菜单数据
async function loadMenuData() {
    try {
        menuData = await apiRequest('/menus');
        console.log('菜单数据加载成功:', Object.keys(menuData).length, '天');
    } catch (error) {
        console.error('加载菜单数据失败:', error);
        menuData = {};
    }
}

// 加载评价数据
async function loadReviewsData() {
    try {
        reviewsData = await apiRequest('/reviews');
        console.log('评价数据加载成功:', reviewsData.length, '条');
    } catch (error) {
        console.error('加载评价数据失败:', error);
        reviewsData = [];
    }
}

// 加载建议数据
async function loadSuggestionsData() {
    try {
        suggestionsData = await apiRequest('/suggestions/approved');
        console.log('建议数据加载成功:', suggestionsData.length, '条');
    } catch (error) {
        console.error('加载建议数据失败:', error);
        suggestionsData = [];
    }
}

// 当前显示的日期
let currentDate = getToday();

// 设置事件监听器
function setupEventListeners() {
    // 日期选择器
    const dateInput = document.getElementById('datePicker');
    if (dateInput) {
        dateInput.value = currentDate;
        dateInput.addEventListener('change', function() {
            currentDate = this.value;
            displayMenuForDate(currentDate);
            updateDateDisplay(currentDate);
        });
    }

    // 日期导航按钮
    const prevDayBtn = document.getElementById('prevDay');
    const todayBtn = document.getElementById('today');
    const nextDayBtn = document.getElementById('nextDay');

    if (prevDayBtn) {
        prevDayBtn.addEventListener('click', function() {
            const date = new Date(currentDate);
            date.setDate(date.getDate() - 1);
            currentDate = formatDate(date);
            updateDatePicker();
            displayMenuForDate(currentDate);
            updateDateDisplay(currentDate);
        });
    }

    if (todayBtn) {
        todayBtn.addEventListener('click', function() {
            currentDate = getToday();
            updateDatePicker();
            displayMenuForDate(currentDate);
            updateDateDisplay(currentDate);
        });
    }

    if (nextDayBtn) {
        nextDayBtn.addEventListener('click', function() {
            const date = new Date(currentDate);
            date.setDate(date.getDate() + 1);
            currentDate = formatDate(date);
            updateDatePicker();
            displayMenuForDate(currentDate);
            updateDateDisplay(currentDate);
        });
    }

    // 评价表单
    const reviewForm = document.getElementById('review-form');
    if (reviewForm) {
        reviewForm.addEventListener('submit', submitReview);
    }

    // 建议表单
    const suggestionForm = document.getElementById('suggestion-form');
    if (suggestionForm) {
        suggestionForm.addEventListener('submit', submitSuggestion);
    }

    // 菜品图片点击事件委托
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('dish-name-clickable') || e.target.closest('.dish-name-clickable')) {
            const clickedElement = e.target.classList.contains('dish-name-clickable') ? 
                e.target : e.target.closest('.dish-name-clickable');
            
            const dishName = clickedElement.getAttribute('data-dish-name');
            const dishImage = clickedElement.getAttribute('data-dish-image');
            
            if (dishName && dishImage) {
                console.log('点击菜品图片:', dishName, dishImage);
                showDishImage(dishName, dishImage);
            }
        }
    });

    // 餐次标签页
    document.querySelectorAll('[data-bs-toggle="tab"]').forEach(tab => {
        tab.addEventListener('shown.bs.tab', function(e) {
            const targetId = e.target.getAttribute('data-bs-target');
            console.log('切换到标签页:', targetId);
        });
    });
}

// 更新日期选择器
function updateDatePicker() {
    const dateInput = document.getElementById('datePicker');
    if (dateInput) {
        dateInput.value = currentDate;
    }
}

// 显示今日菜单
function displayTodayMenu() {
    const today = getToday();
    console.log('今天的日期:', today);
    console.log('可用菜单日期:', Object.keys(menuData));
    
    // 始终使用今天的日期，无论是否有菜单数据
    currentDate = today;
    console.log('使用今天的日期:', today);
    
    // 如果今天没有菜单数据，将显示空白菜单
    if (!menuData[today]) {
        console.log('今天没有菜单数据，将显示空白菜单');
    }
    
    updateDatePicker();
    displayMenuForDate(currentDate);
    updateDateDisplay(currentDate);
}

// 显示指定日期的菜单
function displayMenuForDate(date) {
    console.log('显示日期菜单:', date);
    console.log('可用菜单日期:', Object.keys(menuData));
    
    const dayMenu = menuData[date] || { breakfast: [], lunch: [], dinner: [] };
    console.log('当日菜单数据:', dayMenu);
    
    displayMealMenu('breakfast-menu', dayMenu.breakfast || []);
    displayMealMenu('lunch-menu', dayMenu.lunch || []);
    displayMealMenu('dinner-menu', dayMenu.dinner || []);
    
    // 更新日期显示
    updateDateDisplay(date);
}

// 显示单个餐次菜单
function displayMealMenu(containerId, menuItems) {
    const container = document.getElementById(containerId);
    if (!container) {
        console.error('未找到容器:', containerId);
        return;
    }
    
    if (!menuItems || menuItems.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-utensils"></i>
                <p>暂无菜单信息</p>
            </div>
        `;
        return;
    }
    
    let html = '';
    
    // 将菜品按两列分组
    for (let i = 0; i < menuItems.length; i += 2) {
        html += '<div class="row mb-2">';
        
        // 第一列
        html += '<div class="col-6">';
        html += createMenuItemHTML(menuItems[i]);
        html += '</div>';
        
        // 第二列（如果存在）
        html += '<div class="col-6">';
        if (i + 1 < menuItems.length) {
            html += createMenuItemHTML(menuItems[i + 1]);
        }
        html += '</div>';
        
        html += '</div>';
    }
    
    container.innerHTML = html;
}

// 创建菜品HTML
function createMenuItemHTML(item) {
    if (!item) return '';
    
    const tags = item.tags ? item.tags.map(tag => 
        `<span class="badge bg-secondary me-1">${tag}</span>`
    ).join('') : '';
    
    const priceDisplay = item.price ? `<span class="text-primary fw-bold">¥${item.price}</span>` : '';
    
    const imageIcon = item.image ? '<i class="fas fa-image text-info ms-1" title="有图片"></i>' : '';
    
    const dishName = item.image ? 
        `<span class="dish-name-clickable" data-dish-name="${item.name}" data-dish-image="${item.image}">${item.name}${imageIcon}</span>` :
        item.name;
    
    return `
        <div class="menu-item">
            <div class="d-flex justify-content-between align-items-start">
                <div>
                    <h6 class="mb-1">${dishName}</h6>
                    ${item.description ? `<p class="text-muted small mb-1">${item.description}</p>` : ''}
                    <div class="mb-1">${tags}</div>
                    ${priceDisplay}
                </div>
            </div>
        </div>
    `;
}

// 显示菜品图片
function showDishImage(dishName, imageSrc) {
    // 创建模态框
    const modal = document.createElement('div');
    modal.className = 'dish-image-modal';
    modal.innerHTML = `
        <div class="dish-image-content">
            <span class="dish-image-close" onclick="closeDishImage()">&times;</span>
            <h5 class="dish-image-title">${dishName}</h5>
            <img src="${imageSrc}" alt="${dishName}" class="dish-image-img">
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // 添加关闭事件
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            closeDishImage();
        }
    });
    
    // 显示动画
    setTimeout(() => {
        modal.classList.add('show');
    }, 10);
}

// 关闭菜品图片
function closeDishImage() {
    const modal = document.querySelector('.dish-image-modal');
    if (modal) {
        modal.classList.remove('show');
        setTimeout(() => {
            modal.remove();
        }, 300);
    }
}

// 注意：已移除日期回退功能，现在直接显示今日菜单（空白也没关系）

// 更新日期显示
function updateDateDisplay(date) {
    const dateObj = new Date(date + 'T00:00:00');
    const options = { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        weekday: 'long'
    };
    const formattedDate = dateObj.toLocaleDateString('zh-CN', options);
    
    // 更新页面标题
    const menuTitle = document.querySelector('#menu h2');
    if (menuTitle) {
        const today = getToday();
        const titleText = date === today ? '今日菜单' : `${formattedDate} 菜单`;
        menuTitle.innerHTML = `<i class="fas fa-utensils me-2"></i>${titleText}`;
    }
    
    // 更新其他日期显示元素
    const dateDisplays = document.querySelectorAll('.date-display');
    dateDisplays.forEach(display => {
        display.textContent = formattedDate;
    });
}

// 显示评价
function displayReviews() {
    const container = document.getElementById('reviews-list');
    if (!container) return;
    
    if (!reviewsData || reviewsData.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-comment"></i>
                <p>暂无评价信息</p>
            </div>
        `;
        return;
    }
    
    // 计算分页
    const totalPages = Math.ceil(reviewsData.length / itemsPerPage);
    const startIndex = (reviewsCurrentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentReviews = reviewsData.slice(startIndex, endIndex);
    
    // 生成评价HTML
    const reviewsHtml = currentReviews.map(review => `
        <div class="review-item">
            <div class="d-flex justify-content-between align-items-start mb-2">
                <div>
                    <h6 class="mb-1">${review.dish_name}</h6>
                    <div class="rating mb-1">
                        ${generateStarRating(review.rating)}
                    </div>
                </div>
                <small class="text-muted">${formatDateTime(review.date || review.created_at)}</small>
            </div>
            ${review.content ? `<p class="mb-1">${review.content}</p>` : ''}
            <small class="text-muted">— ${review.author}</small>
        </div>
    `).join('');
    
    // 生成分页控件
    const paginationHtml = generatePagination(reviewsCurrentPage, totalPages, 'reviews');
    
    container.innerHTML = reviewsHtml + paginationHtml;
}

// 生成星级评分HTML
function generateStarRating(rating) {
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

// 提交评价
async function submitReview(e) {
    e.preventDefault();
    
    const form = e.target;
    const formData = new FormData(form);
    
    const reviewData = {
        dish_name: formData.get('dish_name'),
        rating: parseInt(formData.get('rating')),
        content: formData.get('content'),
        author: formData.get('author')
    };
    
    if (!reviewData.dish_name || !reviewData.rating || !reviewData.author) {
        showError('请填写必要信息');
        return;
    }
    
    try {
        await apiRequest('/reviews', {
            method: 'POST',
            body: JSON.stringify(reviewData)
        });
        
        showSuccess('评价提交成功！');
        form.reset();
        
        // 刷新评价数据
        await loadReviewsData();
        displayReviews();
        
    } catch (error) {
        showError('评价提交失败：' + error.message);
    }
}

// 显示建议
function displaySuggestions() {
    const container = document.getElementById('suggestions-list');
    if (!container) {
        console.log('未找到建议显示容器: suggestions-list');
        return;
    }
    
    // suggestionsData 已经是已批准的建议
    console.log('当前建议数据:', suggestionsData);
    
    if (!suggestionsData || suggestionsData.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-lightbulb"></i>
                <p>暂无建议信息</p>
            </div>
        `;
        return;
    }
    
    // 计算分页
    const totalPages = Math.ceil(suggestionsData.length / itemsPerPage);
    const startIndex = (suggestionsCurrentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentSuggestions = suggestionsData.slice(startIndex, endIndex);
    console.log('显示建议数量:', currentSuggestions.length);
    
    // 生成建议HTML
    const suggestionsHtml = currentSuggestions.map(suggestion => `
        <div class="suggestion-item border rounded p-3 mb-3">
            <div class="d-flex justify-content-between align-items-start mb-2">
                <h6 class="mb-1 text-primary">💡 建议</h6>
                <small class="text-muted">${formatDateTime(suggestion.created_at)}</small>
            </div>
            <p class="mb-2">${suggestion.content}</p>
            ${suggestion.admin_reply ? `
                <div class="admin-reply bg-light p-2 rounded mb-2">
                    <strong class="text-success">🎯 管理员回复：</strong>
                    <span>${suggestion.admin_reply}</span>
                </div>
            ` : ''}
            <small class="text-muted">— ${suggestion.author}</small>
        </div>
    `).join('');
    
    // 生成分页控件
    const paginationHtml = generatePagination(suggestionsCurrentPage, totalPages, 'suggestions');
    
    container.innerHTML = suggestionsHtml + paginationHtml;
    console.log('建议显示完成');
}

// 提交建议
async function submitSuggestion(e) {
    e.preventDefault();
    
    const form = e.target;
    const formData = new FormData(form);
    
    const suggestionData = {
        content: formData.get('content') || document.getElementById('suggestion-text').value,
        author: formData.get('author') || document.getElementById('suggester-name').value
    };
    
    if (!suggestionData.content || !suggestionData.author) {
        showError('请填写完整信息');
        return;
    }
    
    try {
        await apiRequest('/suggestions', {
            method: 'POST',
            body: JSON.stringify(suggestionData)
        });
        
        showSuccess('建议提交成功，等待管理员审核！');
        form.reset();
        
        // 刷新建议数据
        await loadSuggestionsData();
        displaySuggestions();
        
    } catch (error) {
        showError('建议提交失败：' + error.message);
    }
}

// 格式化日期时间
function formatDateTime(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// 显示成功消息
function showSuccess(message) {
    showToast(message, 'success');
}

// 显示错误消息
function showError(message) {
    showToast(message, 'error');
}

// 生成分页控件HTML
function generatePagination(currentPage, totalPages, type) {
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
                        onclick="changePage('${type}', ${currentPage - 1})" ${prevDisabled}>
                    <i class="fas fa-chevron-left"></i> 上一页
                </button>
                <button class="btn btn-sm btn-outline-secondary ${nextDisabled}" 
                        onclick="changePage('${type}', ${currentPage + 1})" ${nextDisabled}>
                    下一页 <i class="fas fa-chevron-right"></i>
                </button>
            </div>
        </div>
    `;
}

// 切换页面
function changePage(type, page) {
    if (type === 'reviews') {
        const totalPages = Math.ceil(reviewsData.length / itemsPerPage);
        if (page < 1 || page > totalPages) return;
        
        reviewsCurrentPage = page;
        displayReviews();
    } else if (type === 'suggestions') {
        const totalPages = Math.ceil(suggestionsData.length / itemsPerPage);
        if (page < 1 || page > totalPages) return;
        
        suggestionsCurrentPage = page;
        displaySuggestions();
    }
}

// 显示提示消息
function showToast(message, type = 'info', duration = 3000) {
    // 创建提示元素
    const toast = document.createElement('div');
    toast.className = `toast-message toast-${type}`;
    toast.textContent = message;
    
    // 样式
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
        transition: 'all 0.3s ease',
        maxWidth: '400px',
        wordWrap: 'break-word'
    });
    
    // 根据类型设置颜色
    if (type === 'success') {
        toast.style.backgroundColor = '#28a745';
    } else if (type === 'error') {
        toast.style.backgroundColor = '#dc3545';
    } else if (type === 'info') {
        toast.style.backgroundColor = '#17a2b8';
    } else {
        toast.style.backgroundColor = '#6c757d';
    }
    
    document.body.appendChild(toast);
    
    // 显示动画
    setTimeout(() => {
        toast.style.opacity = '1';
        toast.style.transform = 'translateX(0)';
    }, 100);
    
    // 自动隐藏
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        setTimeout(() => {
            if (document.body.contains(toast)) {
                document.body.removeChild(toast);
            }
        }, 300);
    }, duration);
}

// 全局错误处理
window.addEventListener('error', function(e) {
    console.error('页面错误:', e.error);
});

window.addEventListener('unhandledrejection', function(e) {
    console.error('未处理的Promise拒绝:', e.reason);
});

// 导出供其他脚本使用
window.MenuSystem = {
    loadData,
    displayTodayMenu,
    showDishImage,
    closeDishImage
};
