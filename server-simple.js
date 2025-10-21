const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
// const multer = require('multer'); // 暂时不使用multer

const app = express();
const PORT = process.env.PORT || 8000;

// 中间件
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 静态文件服务
app.use(express.static('.', {
    index: ['index.html']
}));

// 数据文件路径
const DATA_DIR = './data';
const MENU_FILE = path.join(DATA_DIR, 'menu.json');
const REVIEWS_FILE = path.join(DATA_DIR, 'reviews.json');
const SUGGESTIONS_FILE = path.join(DATA_DIR, 'suggestions.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

// 确保数据目录和上传目录存在
if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

const UPLOADS_DIR = './uploads';
if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// 提供上传文件的静态访问
app.use('/uploads', express.static(UPLOADS_DIR));

// 初始化数据文件
function initializeDataFiles() {
    // 初始化用户文件
    if (!fs.existsSync(USERS_FILE)) {
        const users = [{
            id: 1,
            username: 'admin',
            password: 'admin123', // 在实际项目中应该加密
            role: 'admin'
        }];
        fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
    }

    // 初始化菜单文件
    if (!fs.existsSync(MENU_FILE)) {
        const today = new Date().toISOString().split('T')[0];
        const menuData = {
            [today]: {
                breakfast: [
                    { id: 1, name: '小笼包', description: '鲜美多汁', price: 8.00 },
                    { id: 2, name: '豆浆', description: '香醇浓郁', price: 3.00 }
                ],
                lunch: [
                    { id: 3, name: '宫保鸡丁', description: '麻辣香鲜', price: 15.00 },
                    { id: 4, name: '米饭', description: '香喷喷的米饭', price: 2.00 }
                ],
                dinner: [
                    { id: 5, name: '红烧肉', description: '肥而不腻', price: 18.00 },
                    { id: 6, name: '青菜汤', description: '清淡爽口', price: 5.00 }
                ]
            }
        };
        fs.writeFileSync(MENU_FILE, JSON.stringify(menuData, null, 2));
    }

    // 初始化评价文件
    if (!fs.existsSync(REVIEWS_FILE)) {
        const reviews = [
            {
                id: 1,
                dish_name: '宫保鸡丁',
                rating: 5,
                content: '非常好吃，麻辣适中！',
                author: '小王',
                date: new Date().toISOString()
            }
        ];
        fs.writeFileSync(REVIEWS_FILE, JSON.stringify(reviews, null, 2));
    }

    // 初始化建议文件
    if (!fs.existsSync(SUGGESTIONS_FILE)) {
        const suggestions = [];
        fs.writeFileSync(SUGGESTIONS_FILE, JSON.stringify(suggestions, null, 2));
    }
}

// 读取JSON文件
function readJsonFile(filepath) {
    try {
        if (fs.existsSync(filepath)) {
            const data = fs.readFileSync(filepath, 'utf8');
            return JSON.parse(data);
        }
        return [];
    } catch (error) {
        console.error('读取文件失败:', error);
        return [];
    }
}

// 写入JSON文件
function writeJsonFile(filepath, data) {
    try {
        fs.writeFileSync(filepath, JSON.stringify(data, null, 2));
        return true;
    } catch (error) {
        console.error('写入文件失败:', error);
        return false;
    }
}

// 简单的认证中间件
function authenticate(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: '未授权访问' });
    }
    
    const token = authHeader.substring(7);
    // 简单验证（在实际项目中应该使用JWT）
    if (token === 'admin-token') {
        req.user = { username: 'admin', role: 'admin' };
        next();
    } else {
        res.status(401).json({ error: '无效的令牌' });
    }
}

// API路由

// 用户登录
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    
    if (!username || !password) {
        return res.status(400).json({ error: '用户名和密码不能为空' });
    }
    
    const users = readJsonFile(USERS_FILE);
    const user = users.find(u => u.username === username && u.password === password);
    
    if (user) {
        res.json({
            message: '登录成功',
            token: 'admin-token', // 简化的token
            user: {
                id: user.id,
                username: user.username,
                role: user.role
            }
        });
    } else {
        res.status(401).json({ error: '用户名或密码错误' });
    }
});

// 管理后台兼容的登录端点
app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body;
    
    if (!username || !password) {
        return res.status(400).json({ error: '用户名和密码不能为空' });
    }
    
    const users = readJsonFile(USERS_FILE);
    const user = users.find(u => u.username === username && u.password === password);
    
    if (user) {
        res.json({
            message: '登录成功',
            token: 'admin-token', // 简化的token
            user: {
                id: user.id,
                username: user.username,
                role: user.role
            }
        });
    } else {
        res.status(401).json({ error: '用户名或密码错误' });
    }
});

// 获取菜单
app.get('/api/menus', (req, res) => {
    const menuData = readJsonFile(MENU_FILE);
    res.json(menuData);
});

// 添加菜品
app.post('/api/menus', authenticate, (req, res) => {
    const { date, mealType, name, description, price, image, tags } = req.body;
    
    if (!date || !mealType || !name) {
        return res.status(400).json({ error: '缺少必要字段' });
    }
    
    const menuData = readJsonFile(MENU_FILE);
    
    if (!menuData[date]) {
        menuData[date] = {};
    }
    if (!menuData[date][mealType]) {
        menuData[date][mealType] = [];
    }
    
    let imagePath = null;
    
    // 处理base64图片上传
    if (image && image.startsWith('data:image/')) {
        try {
            const base64Data = image.replace(/^data:image\/\w+;base64,/, '');
            const imageBuffer = Buffer.from(base64Data, 'base64');
            const imageExt = image.match(/data:image\/(\w+);/)[1];
            const imageName = `dish_${Date.now()}.${imageExt}`;
            imagePath = path.join(UPLOADS_DIR, imageName);
            
            fs.writeFileSync(imagePath, imageBuffer);
            imagePath = `/uploads/${imageName}`; // 相对路径用于前端显示
        } catch (error) {
            console.error('图片保存失败:', error);
        }
    }
    
    const newDish = {
        id: Date.now(),
        name,
        description: description || '',
        price: parseFloat(price) || 0,
        image: imagePath,
        tags: tags || [],
        sort_order: menuData[date][mealType].length
    };
    
    menuData[date][mealType].push(newDish);
    
    if (writeJsonFile(MENU_FILE, menuData)) {
        res.json({ message: '菜品添加成功', dish: newDish });
    } else {
        res.status(500).json({ error: '保存失败' });
    }
});

// 删除菜品
app.delete('/api/menus/:date/:mealType/:dishId', authenticate, (req, res) => {
    const { date, mealType, dishId } = req.params;
    const menuData = readJsonFile(MENU_FILE);
    
    if (menuData[date] && menuData[date][mealType]) {
        menuData[date][mealType] = menuData[date][mealType].filter(
            dish => dish.id !== parseInt(dishId)
        );
        
        if (writeJsonFile(MENU_FILE, menuData)) {
            res.json({ message: '菜品删除成功' });
        } else {
            res.status(500).json({ error: '保存失败' });
        }
    } else {
        res.status(404).json({ error: '菜品不存在' });
    }
});

// 获取评价
app.get('/api/reviews', (req, res) => {
    const reviews = readJsonFile(REVIEWS_FILE);
    res.json(reviews);
});

// 添加评价
app.post('/api/reviews', (req, res) => {
    const { dish_name, rating, content, author } = req.body;
    
    if (!dish_name || !rating) {
        return res.status(400).json({ error: '菜品名称和评分不能为空' });
    }
    
    const reviews = readJsonFile(REVIEWS_FILE);
    const newReview = {
        id: Date.now(),
        dish_name,
        rating: parseInt(rating),
        content: content || '',
        author: author || '匿名',
        date: new Date().toISOString()
    };
    
    reviews.push(newReview);
    
    if (writeJsonFile(REVIEWS_FILE, reviews)) {
        res.json({ message: '评价提交成功', review: newReview });
    } else {
        res.status(500).json({ error: '保存失败' });
    }
});

// 删除评价
app.delete('/api/reviews/:reviewId', authenticate, (req, res) => {
    const { reviewId } = req.params;
    const reviews = readJsonFile(REVIEWS_FILE);
    
    const filteredReviews = reviews.filter(review => review.id !== parseInt(reviewId));
    
    if (writeJsonFile(REVIEWS_FILE, filteredReviews)) {
        res.json({ message: '评价删除成功' });
    } else {
        res.status(500).json({ error: '保存失败' });
    }
});

// 获取建议
app.get('/api/suggestions', authenticate, (req, res) => {
    const suggestions = readJsonFile(SUGGESTIONS_FILE);
    res.json(suggestions);
});

// 获取已批准的建议（公开访问，前端显示用）
app.get('/api/suggestions/approved', (req, res) => {
    const suggestions = readJsonFile(SUGGESTIONS_FILE);
    const approvedSuggestions = suggestions.filter(s => s.status === 'approved');
    res.json(approvedSuggestions);
});

// 添加建议
app.post('/api/suggestions', (req, res) => {
    const { content, author } = req.body;
    
    if (!content) {
        return res.status(400).json({ error: '建议内容不能为空' });
    }
    
    const suggestions = readJsonFile(SUGGESTIONS_FILE);
    const newSuggestion = {
        id: Date.now(),
        content,
        author: author || '匿名',
        status: 'pending',
        created_at: new Date().toISOString()
    };
    
    suggestions.push(newSuggestion);
    
    if (writeJsonFile(SUGGESTIONS_FILE, suggestions)) {
        res.json({ message: '建议提交成功', suggestion: newSuggestion });
    } else {
        res.status(500).json({ error: '保存失败' });
    }
});

// 获取统计数据
app.get('/api/stats', authenticate, (req, res) => {
    const menuData = readJsonFile(MENU_FILE);
    const reviews = readJsonFile(REVIEWS_FILE);
    const suggestions = readJsonFile(SUGGESTIONS_FILE);
    
    // 使用时区安全的日期计算
    const now = new Date();
    const today = now.getFullYear() + '-' + 
                  String(now.getMonth() + 1).padStart(2, '0') + '-' + 
                  String(now.getDate()).padStart(2, '0');
    
    console.log('📊 统计API计算的今日日期:', today);
    
    const todayMenus = menuData[today] || {};
    const totalDishes = Object.values(todayMenus).reduce((total, meals) => total + (meals ? meals.length : 0), 0);
    
    const stats = {
        totalDishes,
        totalReviews: reviews.length,
        totalSuggestions: suggestions.length,
        pendingSuggestions: suggestions.filter(s => s.status === 'pending').length,
        approvedSuggestions: suggestions.filter(s => s.status === 'approved').length,
        rejectedSuggestions: suggestions.filter(s => s.status === 'rejected').length
    };
    
    console.log('📊 统计数据:', stats);
    res.json(stats);
});

// 获取热门菜品统计
app.get('/api/stats/popular-dishes', authenticate, (req, res) => {
    const reviews = readJsonFile(REVIEWS_FILE);
    const menuData = readJsonFile(MENU_FILE);
    
    // 统计菜品评价数量和平均评分
    const dishStats = {};
    
    reviews.forEach(review => {
        const dishName = review.dish_name;
        if (!dishStats[dishName]) {
            dishStats[dishName] = {
                name: dishName,
                totalReviews: 0,
                totalRating: 0,
                averageRating: 0
            };
        }
        
        dishStats[dishName].totalReviews++;
        dishStats[dishName].totalRating += review.rating;
        dishStats[dishName].averageRating = dishStats[dishName].totalRating / dishStats[dishName].totalReviews;
    });
    
    // 按评价数量排序，取前10个
    const popularDishes = Object.values(dishStats)
        .sort((a, b) => {
            // 先按评价数量排序，再按平均评分排序
            if (b.totalReviews !== a.totalReviews) {
                return b.totalReviews - a.totalReviews;
            }
            return b.averageRating - a.averageRating;
        })
        .slice(0, 10);
    
    console.log('🍽️ 热门菜品排行:', popularDishes);
    res.json(popularDishes);
});

// 获取评价趋势统计
app.get('/api/stats/review-trends', authenticate, (req, res) => {
    const reviews = readJsonFile(REVIEWS_FILE);
    
    // 按日期统计评价数量和平均评分
    const trends = {};
    
    reviews.forEach(review => {
        const date = review.created_at.split('T')[0]; // 提取日期部分
        if (!trends[date]) {
            trends[date] = {
                date: date,
                reviewCount: 0,
                totalRating: 0,
                averageRating: 0
            };
        }
        
        trends[date].reviewCount++;
        trends[date].totalRating += review.rating;
        trends[date].averageRating = trends[date].totalRating / trends[date].reviewCount;
    });
    
    // 转换为数组并按日期排序
    const trendData = Object.values(trends)
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .slice(-30); // 只取最近30天的数据
    
    console.log('📈 评价趋势数据:', trendData);
    res.json(trendData);
});

// 更新菜品排序
app.put('/api/menus/:date/:mealType/reorder', authenticate, (req, res) => {
    const { date, mealType } = req.params;
    const { dishId, direction } = req.body;
    
    const menuData = readJsonFile(MENU_FILE);
    
    if (!menuData[date] || !menuData[date][mealType]) {
        return res.status(404).json({ error: '菜单不存在' });
    }
    
    const dishes = menuData[date][mealType];
    const dishIndex = dishes.findIndex(dish => dish.id === parseInt(dishId));
    
    if (dishIndex === -1) {
        return res.status(404).json({ error: '菜品不存在' });
    }
    
    if (direction === 'up' && dishIndex > 0) {
        [dishes[dishIndex], dishes[dishIndex - 1]] = [dishes[dishIndex - 1], dishes[dishIndex]];
    } else if (direction === 'down' && dishIndex < dishes.length - 1) {
        [dishes[dishIndex], dishes[dishIndex + 1]] = [dishes[dishIndex + 1], dishes[dishIndex]];
    }
    
    // 更新sort_order
    dishes.forEach((dish, index) => {
        dish.sort_order = index;
    });
    
    if (writeJsonFile(MENU_FILE, menuData)) {
        res.json({ message: '菜品排序更新成功' });
    } else {
        res.status(500).json({ error: '保存失败' });
    }
});

// 更新建议状态
app.put('/api/suggestions/:id', authenticate, (req, res) => {
    const { id } = req.params;
    const { status, admin_reply } = req.body;
    
    const suggestions = readJsonFile(SUGGESTIONS_FILE);
    const suggestion = suggestions.find(s => s.id === parseInt(id));
    
    if (!suggestion) {
        return res.status(404).json({ error: '建议不存在' });
    }
    
    if (status) suggestion.status = status;
    if (admin_reply) suggestion.admin_reply = admin_reply;
    suggestion.updated_at = new Date().toISOString();
    
    if (writeJsonFile(SUGGESTIONS_FILE, suggestions)) {
        res.json({ message: '建议状态更新成功', suggestion });
    } else {
        res.status(500).json({ error: '保存失败' });
    }
});

// 删除建议
app.delete('/api/suggestions/:id', authenticate, (req, res) => {
    const { id } = req.params;
    const suggestions = readJsonFile(SUGGESTIONS_FILE);
    
    const filteredSuggestions = suggestions.filter(s => s.id !== parseInt(id));
    
    if (writeJsonFile(SUGGESTIONS_FILE, filteredSuggestions)) {
        res.json({ message: '建议删除成功' });
    } else {
        res.status(500).json({ error: '保存失败' });
    }
});

// 错误处理中间件
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: '服务器内部错误' });
});

// 404处理
app.use((req, res) => {
    res.status(404).json({ error: '接口不存在' });
});

// 启动服务器
initializeDataFiles();

app.listen(PORT, () => {
    console.log('');
    console.log('🎉 食堂菜单系统启动成功！');
    console.log('');
    console.log('📱 访问地址:');
    console.log(`   主页: http://localhost:${PORT}`);
    console.log(`   管理后台: http://localhost:${PORT}/admin/`);
    console.log('');
    console.log('🔑 默认管理员账户:');
    console.log('   用户名: admin');
    console.log('   密码: admin123');
    console.log('');
    console.log('💾 数据存储: JSON文件 (简化版)');
    console.log('');
    console.log('按 Ctrl+C 停止服务器');
    console.log('');
});

// 优雅关闭
process.on('SIGINT', () => {
    console.log('\n👋 服务器正在关闭...');
    process.exit(0);
});

process.on('SIGTERM', () => {
    console.log('\n👋 服务器正在关闭...');
    process.exit(0);
});
