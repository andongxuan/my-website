// 数据库初始化脚本
const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');

const DB_PATH = './data/cafeteria.db';
const MENU_DATA_PATH = './data/menu.json';
const REVIEWS_DATA_PATH = './data/reviews.json';

// 确保data目录存在
if (!fs.existsSync('./data')) {
    fs.mkdirSync('./data', { recursive: true });
}

// 连接数据库
const db = new sqlite3.Database(DB_PATH, (err) => {
    if (err) {
        console.error('数据库连接失败:', err.message);
        process.exit(1);
    } else {
        console.log('✅ 数据库连接成功');
        initDatabase();
    }
});

// 初始化数据库
async function initDatabase() {
    try {
        console.log('📊 开始初始化数据库...');
        
        // 创建表
        await createTables();
        
        // 创建管理员用户
        await createAdminUser();
        
        // 导入初始数据
        await importInitialData();
        
        console.log('🎉 数据库初始化完成！');
        console.log('');
        console.log('默认管理员账户:');
        console.log('用户名: admin');
        console.log('密码: admin123');
        
        db.close();
        
    } catch (error) {
        console.error('❌ 数据库初始化失败:', error);
        process.exit(1);
    }
}

// 创建数据库表
function createTables() {
    return new Promise((resolve, reject) => {
        const tables = [
            // 用户表
            `CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                role TEXT DEFAULT 'user',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`,
            
            // 菜单表
            `CREATE TABLE IF NOT EXISTS menus (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                date TEXT NOT NULL,
                meal_type TEXT NOT NULL,
                name TEXT NOT NULL,
                description TEXT,
                price DECIMAL(10,2),
                image TEXT,
                tags TEXT,
                sort_order INTEGER DEFAULT 0,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`,
            
            // 评价表
            `CREATE TABLE IF NOT EXISTS reviews (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                dish_name TEXT NOT NULL,
                rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
                content TEXT,
                author TEXT NOT NULL,
                date DATETIME DEFAULT CURRENT_TIMESTAMP,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`,
            
            // 建议表
            `CREATE TABLE IF NOT EXISTS suggestions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                content TEXT NOT NULL,
                author TEXT NOT NULL,
                status TEXT DEFAULT 'pending',
                admin_reply TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`
        ];

        let completed = 0;
        const total = tables.length;

        tables.forEach((sql, index) => {
            db.run(sql, (err) => {
                if (err) {
                    console.error(`创建表 ${index + 1} 失败:`, err.message);
                    reject(err);
                } else {
                    console.log(`✅ 创建表 ${index + 1}/${total} 完成`);
                    completed++;
                    if (completed === total) {
                        resolve();
                    }
                }
            });
        });
    });
}

// 创建管理员用户
async function createAdminUser() {
    return new Promise(async (resolve, reject) => {
        try {
            const hashedPassword = await bcrypt.hash('admin123', 10);
            
            db.run(
                'INSERT OR REPLACE INTO users (id, username, password, role) VALUES (1, ?, ?, ?)',
                ['admin', hashedPassword, 'admin'],
                function(err) {
                    if (err) {
                        console.error('创建管理员用户失败:', err.message);
                        reject(err);
                    } else {
                        console.log('✅ 管理员用户创建完成');
                        resolve();
                    }
                }
            );
        } catch (error) {
            reject(error);
        }
    });
}

// 导入初始数据
async function importInitialData() {
    try {
        // 导入菜单数据
        if (fs.existsSync(MENU_DATA_PATH)) {
            await importMenuData();
        } else {
            console.log('⚠️ 未找到初始菜单数据文件，跳过导入');
        }
        
        // 导入评价数据
        if (fs.existsSync(REVIEWS_DATA_PATH)) {
            await importReviewsData();
        } else {
            console.log('⚠️ 未找到初始评价数据文件，跳过导入');
        }
        
    } catch (error) {
        console.error('导入初始数据失败:', error);
        throw error;
    }
}

// 导入菜单数据
function importMenuData() {
    return new Promise((resolve, reject) => {
        try {
            const menuData = JSON.parse(fs.readFileSync(MENU_DATA_PATH, 'utf8'));
            let totalImported = 0;
            let totalToImport = 0;
            
            // 计算总数
            Object.keys(menuData).forEach(date => {
                ['breakfast', 'lunch', 'dinner'].forEach(mealType => {
                    if (menuData[date][mealType]) {
                        totalToImport += menuData[date][mealType].length;
                    }
                });
            });
            
            if (totalToImport === 0) {
                console.log('✅ 菜单数据导入完成 (0条)');
                resolve();
                return;
            }
            
            // 导入数据
            Object.keys(menuData).forEach(date => {
                ['breakfast', 'lunch', 'dinner'].forEach(mealType => {
                    if (menuData[date][mealType]) {
                        menuData[date][mealType].forEach((dish, index) => {
                            const tagsJson = dish.tags ? JSON.stringify(dish.tags) : null;
                            
                            db.run(
                                `INSERT OR IGNORE INTO menus (date, meal_type, name, description, price, image, tags, sort_order) 
                                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                                [date, mealType, dish.name, dish.description, dish.price, dish.image, tagsJson, index],
                                function(err) {
                                    if (err) {
                                        console.error('导入菜品失败:', err.message);
                                    } else {
                                        totalImported++;
                                        if (totalImported === totalToImport) {
                                            console.log(`✅ 菜单数据导入完成 (${totalImported}条)`);
                                            resolve();
                                        }
                                    }
                                }
                            );
                        });
                    }
                });
            });
            
        } catch (error) {
            reject(error);
        }
    });
}

// 导入评价数据
function importReviewsData() {
    return new Promise((resolve, reject) => {
        try {
            const reviewsData = JSON.parse(fs.readFileSync(REVIEWS_DATA_PATH, 'utf8'));
            
            if (!Array.isArray(reviewsData) || reviewsData.length === 0) {
                console.log('✅ 评价数据导入完成 (0条)');
                resolve();
                return;
            }
            
            let totalImported = 0;
            const totalToImport = reviewsData.length;
            
            reviewsData.forEach(review => {
                db.run(
                    'INSERT OR IGNORE INTO reviews (dish_name, rating, content, author, date) VALUES (?, ?, ?, ?, ?)',
                    [review.dish_name, review.rating, review.content, review.author, review.date],
                    function(err) {
                        if (err) {
                            console.error('导入评价失败:', err.message);
                        } else {
                            totalImported++;
                            if (totalImported === totalToImport) {
                                console.log(`✅ 评价数据导入完成 (${totalImported}条)`);
                                resolve();
                            }
                        }
                    }
                );
            });
            
        } catch (error) {
            reject(error);
        }
    });
}

// 错误处理
process.on('unhandledRejection', (reason, promise) => {
    console.error('未处理的Promise拒绝:', reason);
    process.exit(1);
});

process.on('uncaughtException', (error) => {
    console.error('未捕获的异常:', error);
    process.exit(1);
});


