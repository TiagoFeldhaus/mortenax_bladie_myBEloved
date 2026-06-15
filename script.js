// ==================== DETECÇÃO DE PÁGINA ====================
const isLoginPage = document.getElementById('loginForm') !== null;
const isDashboardPage = document.getElementById('foldersGrid') !== null;

// ===================== LOGIN / CADASTRO =====================
if (isLoginPage) {
    // ... (seu código de login/cadastro permanece igual)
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

        if (password !== confirmPassword) {
            alert('❌ As senhas não coincidem!');
            return;
        }
        if (password.length < 4) {
            alert('❌ A senha deve ter pelo menos 4 caracteres!');
            return;
        }

        let users = JSON.parse(localStorage.getItem('users')) || [];
        if (users.some(user => user.username === username)) {
            alert('❌ Este usuário já está cadastrado!');
            return;
        }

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

    // Toggle Sidebar
    const sidebar = document.getElementById('sidebar');
    const toggleBtn = document.getElementById('toggleBtn');
    toggleBtn.addEventListener('click', () => sidebar.classList.toggle('collapsed'));

    // ========== PASTAS POR USUÁRIO ==========
    const foldersKey = `folders_${currentUser}`;

    let folders = JSON.parse(localStorage.getItem(foldersKey)) || [
        { id: 1, name: "Fotos Pessoais", icon: "📷", files: [] },
        { id: 2, name: "Vídeos de Viagem", icon: "🎥", files: [] },
        { id: 3, name: "Projetos", icon: "📁", files: [] }
    ];

    function saveFolders() {
        localStorage.setItem(foldersKey, JSON.stringify(folders));
    }

    function renderFolders() {
        const grid = document.getElementById('foldersGrid');
        grid.innerHTML = '';

        folders.forEach(folder => {
            const fileCount = folder.files ? folder.files.length : 0;
            const div = document.createElement('div');
            div.className = 'folder';
            div.innerHTML = `
                <span>${folder.icon}</span>
                <h3>${folder.name}</h3>
                <small style="color:#bd6565; font-size:12px; margin-top:6px; display:block;">
                    ${fileCount} arquivo${fileCount !== 1 ? 's' : ''}
                </small>
            `;
            div.onclick = () => openFolder(folder.id);
            grid.appendChild(div);
        });
    }

    // ========== MODAL DE PASTA ==========
    let currentFolderId = null;

    function openFolder(id) {
        currentFolderId = id;
        const folder = folders.find(f => f.id === id);
        if (!folder) return;

        document.getElementById('modalFolderTitle').textContent = folder.name;
        document.getElementById('folderModal').classList.remove('hidden');

        renderImagesInModal(folder);
        setupImageUploadListener();
    }

    function closeFolderModal() {
        document.getElementById('folderModal').classList.add('hidden');
        renderFolders();
    }

    // ========== RENDERIZAÇÃO DE IMAGENS ==========
    function renderImagesInModal(folder) {
        const container = document.getElementById('imagesGrid');
        container.innerHTML = '';

        if (!folder.files || folder.files.length === 0) {
            container.innerHTML = `
                <div style="text-align:center; padding:50px 20px; color:#888;">
                    <span style="font-size:48px;">🖼️</span>
                    <p style="margin-top:15px;">Nenhuma imagem nesta pasta ainda.</p>
                    <p style="font-size:13px;">Clique em "Adicionar Imagens" acima.</p>
                </div>
            `;
            return;
        }

        folder.files.forEach(file => {
            const div = document.createElement('div');
            div.className = 'image-item';
            div.innerHTML = `
                <img src="${file.data}" alt="${file.name}">
                <div class="image-actions">
                    <button class="download-btn" title="Baixar imagem">⬇️</button>
                    <button class="delete-btn" title="Excluir imagem">🗑️</button>
                </div>
            `;

            // Clique na imagem → Visualização em modal
            div.querySelector('img').onclick = (e) => {
                e.stopImmediatePropagation();
                showFullImageModal(file.data, file.name);
            };

            // Download
            div.querySelector('.download-btn').onclick = (e) => {
                e.stopImmediatePropagation();
                downloadImage(file.data, file.name);
            };

            // Deletar
            div.querySelector('.delete-btn').onclick = (e) => {
                e.stopImmediatePropagation();
                deleteImageFromFolder(folder.id, file.id);
            };

            container.appendChild(div);
        });
    }

    // ========== UPLOAD DE IMAGENS ==========
    function setupImageUploadListener() {
        const input = document.getElementById('imageUpload');
        input.onchange = null; // remove listener anterior

        input.onchange = function() {
            if (!input.files.length) return;

            const folder = folders.find(f => f.id === currentFolderId);
            if (!folder) return;
            if (!folder.files) folder.files = [];

            const filesArray = Array.from(input.files);
            let processed = 0;
            const total = filesArray.length;

            filesArray.forEach(file => {
                if (!file.type.startsWith('image/')) {
                    alert(`⚠️ ${file.name} não é uma imagem!`);
                    processed++;
                    if (processed === total) input.value = '';
                    return;
                }

                const reader = new FileReader();
                reader.onload = function(ev) {
                    const newImage = {
                        id: Date.now() + Math.floor(Math.random() * 99999),
                        name: file.name,
                        type: 'image',
                        data: ev.target.result
                    };

                    folder.files.push(newImage);
                    processed++;

                    if (processed === total) {
                        saveFolders();
                        renderImagesInModal(folder);
                        renderFolders();
                        input.value = '';
                    }
                };
                reader.readAsDataURL(file);
            });
        };
    }

    // ========== VISUALIZAÇÃO EM MODAL (melhor que nova aba) ==========
    function showFullImageModal(dataUrl, fileName) {
        let modal = document.getElementById('fullImageModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'fullImageModal';
            modal.style.cssText = `
                position:fixed; top:0; left:0; width:100%; height:100%; 
                background:rgba(0,0,0,0.95); display:flex; align-items:center; 
                justify-content:center; z-index:10000; display:none;
            `;
            modal.innerHTML = `
                <div style="position:relative; max-width:95%; max-height:95%;">
                    <button id="closeFullModal" style="position:absolute; top:-15px; right:-15px; background:#fff; color:#000; border:none; border-radius:50%; width:40px; height:40px; font-size:20px; cursor:pointer;">✕</button>
                    <img id="fullImage" style="max-width:100%; max-height:95vh; border-radius:12px; box-shadow:0 0 50px rgba(0,0,0,0.8);">
                    <p id="fullImageName" style="text-align:center; color:#ddd; margin-top:10px;"></p>
                </div>
            `;
            document.body.appendChild(modal);

            modal.querySelector('#closeFullModal').onclick = () => modal.style.display = 'none';
            modal.onclick = (e) => {
                if (e.target === modal) modal.style.display = 'none';
            };
        }

        document.getElementById('fullImage').src = dataUrl;
        document.getElementById('fullImageName').textContent = fileName;
        modal.style.display = 'flex';
    }

    // ========== DOWNLOAD DA IMAGEM ==========
    function downloadImage(dataUrl, fileName) {
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    function deleteImageFromFolder(folderId, imageId) {
        if (!confirm('Deseja realmente excluir esta imagem?')) return;

        const folder = folders.find(f => f.id === folderId);
        if (!folder) return;

        folder.files = folder.files.filter(img => img.id !== imageId);
        saveFolders();
        renderImagesInModal(folder);
        renderFolders();
    }

    // Fechar modal da pasta
    const folderModal = document.getElementById('folderModal');
    if (folderModal) {
        folderModal.addEventListener('click', (e) => {
            if (e.target === folderModal) closeFolderModal();
        });
    }

    // Inicialização
    renderFolders();
}