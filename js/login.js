// 管理员登录页面
class LoginManager {
    constructor() {
        this.token = localStorage.getItem('adminToken');
        this.checkExistingLogin();
    }

    // 检查已有登录状态
    checkExistingLogin() {
        if (this.token) {
            // 验证token是否有效
            this.verifyToken();
        }
    }

    // 验证token
    async verifyToken() {
        try {
            const response = await fetch('/api/stats', {
                headers: {
                    'Authorization': `Bearer ${this.token}`
                }
            });

            if (response.ok) {
                // Token有效，跳转到管理页面
                window.location.href = 'index.html';
            } else {
                // Token无效，清除
                localStorage.removeItem('adminToken');
            }
        } catch (error) {
            console.error('Token验证失败:', error);
            localStorage.removeItem('adminToken');
        }
    }

    // 初始化
    init() {
        this.setupEventListeners();
    }

    // 设置事件监听器
    setupEventListeners() {
        const loginForm = document.getElementById('login-form');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => this.handleLogin(e));
        }

        // 回车键登录
        document.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                const loginBtn = document.getElementById('login-btn');
                if (loginBtn && !loginBtn.disabled) {
                    loginBtn.click();
                }
            }
        });
    }

    // 处理登录
    async handleLogin(e) {
        e.preventDefault();

        const form = e.target;
        const formData = new FormData(form);
        const username = formData.get('username');
        const password = formData.get('password');

        if (!username || !password) {
            this.showError('请填写用户名和密码');
            return;
        }

        const loginBtn = document.getElementById('login-btn');
        const originalText = loginBtn.textContent;
        
        try {
            // 显示加载状态
            loginBtn.disabled = true;
            loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>登录中...';

            const response = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username, password })
            });

            const result = await response.json();

            if (response.ok) {
                // 登录成功
                localStorage.setItem('adminToken', result.token);
                this.showSuccess('登录成功！正在跳转...');
                
                setTimeout(() => {
                    window.location.href = 'index.html';
                }, 1000);
            } else {
                // 登录失败
                this.showError(result.error || '登录失败');
            }

        } catch (error) {
            console.error('登录请求失败:', error);
            this.showError('网络连接失败，请检查服务器是否正常运行');
        } finally {
            // 恢复按钮状态
            loginBtn.disabled = false;
            loginBtn.textContent = originalText;
        }
    }

    // 显示成功消息
    showSuccess(message) {
        this.showMessage(message, 'success');
    }

    // 显示错误消息
    showError(message) {
        this.showMessage(message, 'error');
    }

    // 显示消息
    showMessage(message, type = 'info') {
        // 移除现有消息
        const existingMessage = document.querySelector('.login-message');
        if (existingMessage) {
            existingMessage.remove();
        }

        // 创建消息元素
        const messageDiv = document.createElement('div');
        messageDiv.className = `alert login-message ${type === 'success' ? 'alert-success' : 'alert-danger'}`;
        messageDiv.innerHTML = `
            <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'} me-2"></i>
            ${message}
        `;

        // 插入到表单前
        const loginForm = document.getElementById('login-form');
        if (loginForm) {
            loginForm.parentNode.insertBefore(messageDiv, loginForm);
        }

        // 自动隐藏
        if (type !== 'success') {
            setTimeout(() => {
                if (messageDiv.parentNode) {
                    messageDiv.remove();
                }
            }, 5000);
        }
    }
}

// 初始化登录管理器
const loginManager = new LoginManager();

document.addEventListener('DOMContentLoaded', function() {
    loginManager.init();
});
