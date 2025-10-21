# 食堂菜单系统 - 网络版

> 企业级多用户数据共享菜单管理系统

## 🚀 系统特点

- ✅ **真正的多用户数据共享**：所有用户看到相同的菜单和评价
- ✅ **完整的用户认证**：JWT Token认证，安全可靠
- ✅ **SQLite数据库**：数据持久化存储，不会丢失
- ✅ **RESTful API**：标准化接口设计
- ✅ **图片上传**：支持菜品图片上传和自动压缩
- ✅ **权限管理**：管理员和普通用户权限分离
- ✅ **响应式设计**：完美支持桌面和移动设备

## 📋 系统要求

### 必需环境
- Node.js 16.0+ 
- NPM 包管理器

### 推荐环境
- Node.js 18.0+
- 至少 512MB 可用内存
- 至少 100MB 可用磁盘空间


## 🌐 访问地址

启动成功后，访问以下地址：

- **主页**: http://localhost:3000
- **管理后台**: http://localhost:3000/admin/
- **API文档**: http://localhost:3000/api 

## 🔑 默认管理员账户

- **用户名**: `admin`
- **密码**: `admin123`

> ⚠️ **生产环境请务必修改默认密码！**

## 📊 功能特性

### 🏠 主页功能
- **菜单展示**: 按日期和餐次显示菜单
- **图片查看**: 点击菜品名查看图片（如有）
- **评价系统**: 用户可以评价菜品
- **建议系统**: 用户可以提交建议
- **响应式设计**: 自适应各种屏幕尺寸

### 🛡️ 管理后台
- **仪表盘**: 数据统计和概览
- **菜单管理**: 添加、编辑、删除、排序菜品
- **评价管理**: 查看和删除用户评价
- **建议管理**: 处理用户建议，回复和状态管理
- **图片上传**: 菜品图片上传和管理
- **用户认证**: 安全的登录系统

### 🔧 API接口
- **RESTful设计**: 标准化API接口
- **JWT认证**: 安全的Token认证机制
- **权限控制**: 基于角色的访问控制
- **错误处理**: 完善的错误处理和返回
- **限流保护**: 防止API滥用

## 📁 项目结构

```
项目根目录/
├── server.js              # 主服务器文件
├── package.json           # 依赖配置
├── start-server.bat       # Windows启动脚本
├── README.md              # 本文档
├── index.html             # 主页面
├── admin/
│   ├── index.html         # 管理后台页面
│   └── login.html         # 登录页面
├── js/
│   ├── main-api.js        # 主页JavaScript
│   ├── admin-api.js       # 管理后台JavaScript
│   └── login.js           # 登录JavaScript
├── css/
│   ├── style.css          # 主样式
│   └── responsive.css     # 响应式样式
├── data/
│   ├── cafeteria.db       # SQLite数据库
│   ├── menu.json          # 初始菜单数据
│   └── reviews.json       # 初始评价数据
└── uploads/               # 上传的图片目录
```

## 🗄️ 数据库结构

### 用户表 (users)
- `id` - 主键
- `username` - 用户名
- `password` - 加密密码
- `role` - 用户角色 (admin/user)
- `created_at` - 创建时间

### 菜单表 (menus)
- `id` - 主键
- `date` - 日期
- `meal_type` - 餐次 (breakfast/lunch/dinner)
- `name` - 菜品名称
- `description` - 描述
- `price` - 价格
- `image` - 图片URL
- `tags` - 标签 (JSON)
- `sort_order` - 排序
- `created_at` - 创建时间

### 评价表 (reviews)
- `id` - 主键
- `dish_name` - 菜品名称
- `rating` - 评分 (1-5)
- `content` - 评价内容
- `author` - 评价者
- `created_at` - 创建时间

### 建议表 (suggestions)
- `id` - 主键
- `content` - 建议内容
- `author` - 建议者
- `status` - 状态 (pending/approved/rejected)
- `admin_reply` - 管理员回复
- `created_at` - 创建时间

## 🔒 安全特性

### 认证授权
- JWT Token认证
- 密码bcrypt加密
- 会话管理
- 权限检查

### 数据安全
- SQL注入防护
- XSS攻击防护
- CSRF保护
- 文件上传安全检查

### 系统安全
- 请求限流
- 错误信息过滤
- 安全头设置
- 输入验证

## 🚀 部署到生产环境

### 环境变量配置
创建 `.env` 文件：
```env
PORT=3000
JWT_SECRET=your-super-secret-key-change-this
NODE_ENV=production
```

### PM2部署（推荐）
```bash
# 安装PM2
npm install -g pm2

# 启动应用
pm2 start server.js --name cafeteria-menu

# 设置开机启动
pm2 startup
pm2 save
```

### Docker部署
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["node", "server.js"]
```

### Nginx反向代理
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## 🔧 API接口文档

### 认证接口
- `POST /api/login` - 用户登录

### 菜单接口
- `GET /api/menus` - 获取菜单
- `POST /api/menus` - 添加菜品 (需要管理员)
- `PUT /api/menus/:id/move` - 移动菜品 (需要管理员)
- `DELETE /api/menus/:id` - 删除菜品 (需要管理员)

### 评价接口
- `GET /api/reviews` - 获取评价
- `POST /api/reviews` - 添加评价
- `DELETE /api/reviews/:id` - 删除评价 (需要管理员)

### 建议接口
- `GET /api/suggestions` - 获取建议
- `POST /api/suggestions` - 添加建议
- `PUT /api/suggestions/:id` - 更新建议状态 (需要管理员)
- `DELETE /api/suggestions/:id` - 删除建议 (需要管理员)

### 其他接口
- `POST /api/upload` - 图片上传 (需要管理员)
- `GET /api/stats` - 统计数据 (需要管理员)

## 🐛 故障排除

### 常见问题

1. **端口被占用**
   ```bash
   # 查找占用端口的进程
   netstat -ano | findstr :3000
   # 结束进程
   taskkill /PID <进程ID> /F
   ```

2. **数据库连接失败**
   - 检查 `data/cafeteria.db` 文件是否存在
   - 确保有读写权限

3. **依赖安装失败**
   ```bash
   # 清除缓存重新安装
   npm cache clean --force
   npm install
   ```

4. **图片上传失败**
   - 检查 `uploads/` 目录权限
   - 确保磁盘空间充足

### 日志查看
服务器会在控制台输出详细日志，包括：
- 请求日志
- 错误信息
- 数据库操作
- 认证状态

## 📞 技术支持

如果遇到问题，请检查：
1. Node.js版本是否符合要求
2. 所有依赖是否正确安装
3. 端口是否被占用
4. 文件权限是否正确


**🎉 享受使用食堂菜单系统！**
