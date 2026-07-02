// ==================== DETECÇÃO DE PÁGINA ====================
const isLoginPage = document.getElementById('loginForm') !== null;
const isDashboardPage = document.getElementById('foldersGrid') !== null;

// ===================== LOGIN / CADASTRO =====================
if (isLoginPage) {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const toggleLink = document.getElementById('toggleLink');
    const formTitle = document.getElementById('formTitle');
    const toggleMessage = document.getElementById('toggleMessage');

    let isLogin = true;

    toggleLink.addEventListener('click', (e) => {
        e.preventDefault();
        isLogin = !isLogin;

        if (isLogin) {
            loginForm.classList.remove('hidden');
            registerForm.classList.add('hidden');
            formTitle.textContent = 'Entrar no Sistema';
            toggleMessage.textContent = 'Não tem conta?';
            toggleLink.textContent = 'Cadastre-se';
        } else {
            loginForm.classList.add('hidden');
            registerForm.classList.remove('hidden');
            formTitle.textContent = 'Criar Conta';
            toggleMessage.textContent = 'Já tem conta?';
            toggleLink.textContent = 'Faça Login';
        }
    });

    registerForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const username = document.getElementById('regUsername').value.trim();
        const email = document.getElementById('regEmail').value.trim();
        const password = document.getElementById('regPassword').value;
        const confirmPassword = document.getElementById('regConfirmPassword').value;

        if (password !== confirmPassword) return alert('❌ As senhas não coincidem!');
        if (password.length < 4) return alert('❌ A senha deve ter pelo menos 4 caracteres!');

        let users = JSON.parse(localStorage.getItem('users')) || [];
        if (users.some(user => user.username === username)) return alert('❌ Este usuário já está cadastrado!');

        users.push({ username, email, password });
        localStorage.setItem('users', JSON.stringify(users));

        alert('✅ Cadastro realizado com sucesso!');
        toggleLink.click();
        registerForm.reset();
    });

    loginForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const username = document.getElementById('loginUsername').value.trim();
        const password = document.getElementById('loginPassword').value;

        const users = JSON.parse(localStorage.getItem('users')) || [];
        const userFound = users.find(user => user.username === username && user.password === password);

        if (userFound) {
            localStorage.setItem('logado', 'true');
            localStorage.setItem('usuario', username);
            alert(`✅ Bem-vindo, ${username}!`);
            window.location.href = 'dashboard.html';
        } else {
            alert('❌ Usuário ou senha incorretos!');
        }
    });
}

// ===================== DASHBOARD =====================
if (isDashboardPage) {

    if (localStorage.getItem('logado') !== 'true') {
        window.location.href = 'index.html';
        throw new Error("Não logado");
    }

    const currentUser = localStorage.getItem('usuario') || "Usuário";
    document.getElementById('usernameDisplay').textContent = currentUser;

    const userFoldersKey = `folders_${currentUser}`;

    // Toggle Sidebar
    const sidebar = document.getElementById('sidebar');
    const toggleBtn = document.getElementById('toggleBtn');
    toggleBtn.addEventListener('click', () => sidebar.classList.toggle('collapsed'));

    // Dados - pastas e imagens salvas SOMENTE para esta conta
    let folders = JSON.parse(localStorage.getItem(userFoldersKey)) || [
        { id: 1, name: "Fotos Pessoais", icon: "📷", files: [] },
        { id: 2, name: "Vídeos", icon: "🎥", files: [] },
        { id: 3, name: "Projetos", icon: "📁", files: [] }
    ];

    let currentFolderId = null;

    // ==================== RENDERIZAÇÃO ====================
    function renderFolders() {
        const grid = document.getElementById('foldersGrid');
        grid.innerHTML = '';

        folders.forEach(folder => {
            const div = document.createElement('div');
            div.className = 'folder';
            div.innerHTML = `
                <span>${folder.icon}</span>
                <h3>${folder.name}</h3>
                <small>${folder.files.length} arquivo${folder.files.length !== 1 ? 's' : ''}</small>
            `;
            div.onclick = () => openFolder(folder.id);
            grid.appendChild(div);
        });

        localStorage.setItem(userFoldersKey, JSON.stringify(folders));
    }

    function openFolder(id) {
        currentFolderId = id;
        const folder = folders.find(f => f.id === id);
        if (!folder) return;

        document.getElementById('pageTitle').textContent = folder.name;
        document.getElementById('homeContent').classList.add('hidden');
        document.getElementById('folderContent').classList.remove('hidden');

        renderFiles(folder);
    }

    function renderFiles(folder) {
        const container = document.getElementById('filesContainer');
        container.innerHTML = '';

        if (folder.files.length === 0) {
            container.innerHTML = `<p style="grid-column: 1/-1; text-align: center; color: #888; padding: 40px;">Nenhuma imagem ainda.<br>Clique no botão acima para adicionar.</p>`;
            return;
        }

        folder.files.forEach((file) => {
    const div = document.createElement('div');
    div.className = 'file-item';
    div.innerHTML = `
        <img src="${file.data}" alt="${file.name}">
        <p>${file.name}</p>
        <button class="rename-btn" title="Renomear imagem">✏️</button>
        <button class="delete-btn" title="Apagar imagem">🗑️</button>
    `;
    // Clique na imagem abre o modal (não nos botões de ação)
    div.onclick = (e) => {
        if (!e.target.classList.contains('delete-btn') && !e.target.classList.contains('rename-btn')) {
            showImageModal(file.data, file.name);
        }
    };
    container.appendChild(div);

    // Botão de Renomear
    const renameBtn = div.querySelector('.rename-btn');
    renameBtn.onclick = (e) => {
        e.stopPropagation();
        const newName = prompt('✏️ Digite o novo nome da imagem:', file.name);
        if (newName && newName.trim() !== '') {
            file.name = newName.trim();
            renderFiles(folder);
            localStorage.setItem(userFoldersKey, JSON.stringify(folders));
        }
    };

    // Botão de apagar
    const deleteBtn = div.querySelector('.delete-btn');
    deleteBtn.onclick = (e) => {
        e.stopPropagation();
        if (confirm(`🗑️ Deseja apagar a imagem "${file.name}"?\n\nEsta ação não pode ser desfeita.`)) {
            folder.files = folder.files.filter(f => f.id !== file.id);
            renderFiles(folder);
            localStorage.setItem(userFoldersKey, JSON.stringify(folders));
        }
    };
});
    }

    // Modal de Visualização
    function showImageModal(src, name) {
        let modal = document.getElementById('imageModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'imageModal';
            modal.style.cssText = `position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.9); display:flex; align-items:center; justify-content:center; z-index:1000;`;
            modal.innerHTML = `
                <div class="modal-content" style="max-width:90%; max-height:90%; text-align:center; background:#222; padding:20px; border-radius:12px;">
                    <span class="close-modal" style="float:right; font-size:30px; cursor:pointer;">×</span>
                    <h3 id="modalImageName"></h3>
                    <img id="modalImage" src="" alt="" style="max-width:100%; max-height:70vh; border-radius:8px;">
                </div>
            `;
            document.body.appendChild(modal);

            modal.querySelector('.close-modal').onclick = () => modal.remove();
            modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
        }

        document.getElementById('modalImageName').textContent = name;
        document.getElementById('modalImage').src = src;
        modal.style.display = 'flex';
    }

    // ==================== UPLOAD DE IMAGENS ====================
    function setupUpload() {
        const uploadBtn = document.getElementById('uploadBtn');
        const uploadInput = document.getElementById('fileUpload');

        if (!uploadBtn || !uploadInput) return;

        uploadBtn.addEventListener('click', () => uploadInput.click());

        uploadInput.addEventListener('change', function() {
            const files = this.files;
            if (!files.length || !currentFolderId) return;

            const folder = folders.find(f => f.id === currentFolderId);
            if (!folder) return;

            Array.from(files).forEach(file => {
                if (!file.type.startsWith('image/')) {
                    alert(`❌ ${file.name} não é uma imagem!`);
                    return;
                }

                const reader = new FileReader();
                reader.onload = function(e) {
                    folder.files.push({
                        id: Date.now() + Math.random(),
                        name: file.name,
                        type: file.type,
                        data: e.target.result,
                        uploadedBy: currentUser
                    });
                    renderFiles(folder);
                    localStorage.setItem(userFoldersKey, JSON.stringify(folders));
                };
                reader.readAsDataURL(file);
            });

            this.value = '';
        });
    }

    // Navegação
    function goToHome() {
        document.getElementById('pageTitle').textContent = 'Início';
        document.getElementById('folderContent').classList.add('hidden');
        document.getElementById('homeContent').classList.remove('hidden');
        currentFolderId = null;
    }

    function showSettings() {
        alert('⚙️ Configurações\n\nFuncionalidade em desenvolvimento.');
    }

    function logout() {
        if (confirm('Deseja realmente sair?')) {
            localStorage.removeItem('logado');
            localStorage.removeItem('usuario');
            window.location.href = 'index.html';
        }
    }

    // ==================== INICIALIZAÇÃO ====================
    renderFolders();
    setupUpload();

    // Botão voltar
    document.getElementById('backToFolders').addEventListener('click', goToHome);
}