// Configuração dos projetos (nome: {senha, imagem})
let projects = {
    'projeto-demo': {
        password: '123456',
        image: 'https://pannellum.org/images/alma.jpg',
        title: 'Projeto Demo'
    },
    'casa-modelo': {
        password: 'casa2024',
        image: 'https://pannellum.org/images/cerro-toco-0.jpg',
        title: 'Casa Modelo'
    },
    'apartamento-luxo': {
        password: 'luxo789',
        image: 'https://pannellum.org/images/jfk.jpg',
        title: 'Apartamento de Luxo'
    }
};

const ADMIN_PASSWORD = 'admin123';

let viewer = null;
let previewViewer = null;
let hotspots = [];
let addingHotspot = false;

// Toggle entre modo usuário e admin
document.getElementById('modeToggle').addEventListener('change', function() {
    if (this.checked) {
        showAdminMode();
    } else {
        showUserMode();
    }
});

// Login usuário
document.getElementById('loginForm').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const projectName = document.getElementById('projectName').value.toLowerCase();
    const password = document.getElementById('password').value;
    const errorDiv = document.getElementById('errorMessage');
    
    if (projects[projectName] && projects[projectName].password === password) {
        errorDiv.textContent = '';
        showViewer(projectName);
    } else {
        errorDiv.textContent = 'Nome do projeto ou senha incorretos!';
    }
});

// Login admin
document.getElementById('adminForm').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const password = document.getElementById('adminPassword').value;
    const errorDiv = document.getElementById('errorMessage');
    
    if (password === ADMIN_PASSWORD) {
        errorDiv.textContent = '';
        showAdminPanel();
    } else {
        errorDiv.textContent = 'Senha de admin incorreta!';
    }
});

// Preview da imagem quando selecionada
document.getElementById('imageUpload').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            showImagePreview(e.target.result);
        };
        reader.readAsDataURL(file);
    } else {
        hideImagePreview();
    }
});

// Controles de hotspot
document.getElementById('addHotspotBtn').addEventListener('click', function() {
    addingHotspot = true;
    this.style.background = '#ffc107';
    this.textContent = 'Clique na imagem';
});

document.getElementById('removeHotspotBtn').addEventListener('click', function() {
    hotspots = [];
    updateHotspotsList();
    if (previewViewer) {
        previewViewer.removeAllHotSpots();
    }
});

document.getElementById('testHotspotsBtn').addEventListener('click', function() {
    if (previewViewer && hotspots.length > 0) {
        const currentImage = previewViewer.getPanorama();
        previewViewer.destroy();
        
        const scenes = createScenesConfig(currentImage, hotspots);
        
        previewViewer = pannellum.viewer('previewPanorama', {
            default: {
                firstScene: 'main'
            },
            scenes: scenes
        });
        
        alert('Agora você pode testar os pontos na prévia!');
    } else {
        alert('Adicione pontos com imagens primeiro!');
    }
});

// Criar novo projeto
document.getElementById('createProjectForm').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const name = document.getElementById('newProjectName').value.toLowerCase();
    const password = document.getElementById('newProjectPassword').value;
    const title = document.getElementById('newProjectTitle').value;
    const imageFile = document.getElementById('imageUpload').files[0];
    
    if (projects[name]) {
        alert('Projeto já existe!');
        return;
    }
    
    const reader = new FileReader();
    reader.onload = function(e) {
        projects[name] = {
            password: password,
            image: e.target.result,
            title: title,
            hotspots: [...hotspots]
        };
        
        alert('Projeto criado com sucesso!');
        document.getElementById('createProjectForm').reset();
        hideImagePreview();
        updateProjectsList();
    };
    reader.readAsDataURL(imageFile);
});

// Logout buttons
document.getElementById('logoutBtn').addEventListener('click', function() {
    logout();
});

document.getElementById('adminLogoutBtn').addEventListener('click', function() {
    logout();
});

function createScenesConfig(mainImage, hotspotsArray) {
    const scenes = {
        'main': {
            type: 'equirectangular',
            panorama: mainImage,
            hotSpots: []
        }
    };
    
    // Adicionar hotspots na cena principal
    hotspotsArray.forEach((hotspot, index) => {
        if (hotspot.targetImage) {
            scenes.main.hotSpots.push({
                id: hotspot.id,
                pitch: hotspot.pitch,
                yaw: hotspot.yaw,
                type: 'scene',
                text: hotspot.text,
                sceneId: 'scene_' + index
            });
        }
    });
    
    // Criar cenas secundárias
    hotspotsArray.forEach((hotspot, index) => {
        if (hotspot.targetImage) {
            scenes['scene_' + index] = {
                type: 'equirectangular',
                panorama: hotspot.targetImage,
                hotSpots: []
            };
            
            // Botão voltar
            scenes['scene_' + index].hotSpots.push({
                id: 'back_' + index,
                pitch: 0,
                yaw: 180,
                type: 'scene',
                text: 'Voltar',
                sceneId: 'main'
            });
            
            // Adicionar todos os outros hotspots
            hotspotsArray.forEach((otherHotspot, otherIndex) => {
                if (otherIndex !== index && otherHotspot.targetImage) {
                    scenes['scene_' + index].hotSpots.push({
                        id: otherHotspot.id + '_in_scene_' + index,
                        pitch: otherHotspot.pitch,
                        yaw: otherHotspot.yaw,
                        type: 'scene',
                        text: otherHotspot.text,
                        sceneId: 'scene_' + otherIndex
                    });
                }
            });
        }
    });
    
    return scenes;
}

function showViewer(projectName) {
    const project = projects[projectName];
    
    document.getElementById('loginContainer').style.display = 'none';
    document.getElementById('viewerContainer').style.display = 'flex';
    document.getElementById('projectTitle').textContent = project.title;
    
    if (project.hotspots && project.hotspots.length > 0) {
        const scenes = createScenesConfig(project.image, project.hotspots);
        
        viewer = pannellum.viewer('panorama', {
            default: {
                firstScene: 'main',
                autoRotate: -2,
                compass: true,
                showZoomCtrl: true,
                showFullscreenCtrl: true,
                mouseZoom: true,
                draggable: true,
                keyboardZoom: true,
                showControls: true,
                hfov: 100
            },
            scenes: scenes
        });
    } else {
        viewer = pannellum.viewer('panorama', {
            type: 'equirectangular',
            panorama: project.image,
            autoLoad: true,
            autoRotate: -2,
            compass: true,
            showZoomCtrl: true,
            showFullscreenCtrl: true,
            mouseZoom: true,
            draggable: true,
            keyboardZoom: true,
            showControls: true,
            hfov: 100
        });
    }
}

function showUserMode() {
    document.getElementById('userLogin').style.display = 'block';
    document.getElementById('adminLogin').style.display = 'none';
    document.getElementById('errorMessage').textContent = '';
}

function showAdminMode() {
    document.getElementById('userLogin').style.display = 'none';
    document.getElementById('adminLogin').style.display = 'block';
    document.getElementById('errorMessage').textContent = '';
}

function showAdminPanel() {
    document.getElementById('loginContainer').style.display = 'none';
    document.getElementById('adminPanel').style.display = 'block';
    updateProjectsList();
}

function updateProjectsList() {
    const list = document.getElementById('projectsList');
    list.innerHTML = '';
    
    for (const [name, project] of Object.entries(projects)) {
        const item = document.createElement('div');
        item.className = 'project-item';
        item.innerHTML = `
            <span><strong>${project.title}</strong> (${name})</span>
            <button class="delete-btn" onclick="deleteProject('${name}')">Excluir</button>
        `;
        list.appendChild(item);
    }
}

function deleteProject(name) {
    if (confirm(`Excluir projeto "${projects[name].title}"?`)) {
        delete projects[name];
        updateProjectsList();
    }
}

function showImagePreview(imageSrc) {
    document.getElementById('imagePreview').style.display = 'block';
    
    if (previewViewer) {
        previewViewer.destroy();
    }
    
    setTimeout(() => {
        previewViewer = pannellum.viewer('previewPanorama', {
            type: 'equirectangular',
            panorama: imageSrc,
            autoLoad: true,
            showZoomCtrl: false,
            showFullscreenCtrl: false,
            mouseZoom: true,
            draggable: true,
            showControls: false,
            hfov: 80,
            pitch: 0,
            yaw: 0
        });
        
        previewViewer.on('load', function() {
            previewViewer.on('mousedown', function(event) {
                if (addingHotspot && event.type === 'mousedown') {
                    setTimeout(() => {
                        const pitch = previewViewer.getPitch();
                        const yaw = previewViewer.getYaw();
                        
                        const hotspotId = 'hotspot_' + Date.now();
                        const hotspot = {
                            id: hotspotId,
                            pitch: pitch,
                            yaw: yaw,
                            text: 'Ponto ' + (hotspots.length + 1),
                            targetImage: ''
                        };
                        
                        hotspots.push(hotspot);
                        addHotspotToViewer(hotspot);
                        updateHotspotsList();
                        
                        document.getElementById('addHotspotBtn').style.background = '#28a745';
                        document.getElementById('addHotspotBtn').textContent = 'Adicionar Ponto';
                        addingHotspot = false;
                        
                        alert('Ponto adicionado! Configure a imagem de destino abaixo.');
                    }, 100);
                }
            });
        });
    }, 100);
}

function addHotspotToViewer(hotspot) {
    if (previewViewer) {
        previewViewer.addHotSpot({
            id: hotspot.id,
            pitch: hotspot.pitch,
            yaw: hotspot.yaw,
            type: 'info',
            text: hotspot.text
        });
    }
}

function updateHotspotsList() {
    const list = document.getElementById('hotspotsList');
    list.innerHTML = '';
    
    if (hotspots.length === 0) {
        list.innerHTML = '<p style="color: #666; font-size: 12px;">Nenhum ponto adicionado</p>';
        return;
    }
    
    hotspots.forEach((hotspot, index) => {
        const item = document.createElement('div');
        item.className = 'hotspot-item';
        item.innerHTML = `
            <div><strong>Ponto ${index + 1}</strong></div>
            <input type="text" placeholder="Nome do ponto" value="${hotspot.text}" 
                   onchange="updateHotspotText('${hotspot.id}', this.value)">
            <input type="file" accept="image/*" 
                   onchange="updateHotspotImage('${hotspot.id}', this)">
            <small style="color: #666;">Selecione a imagem 360° que abrirá ao clicar neste ponto</small>
            <button type="button" onclick="removeHotspot('${hotspot.id}')" 
                    style="background: #dc3545; color: white; padding: 4px 8px; border: none; border-radius: 3px; font-size: 10px; margin-top: 5px;">Remover</button>
        `;
        list.appendChild(item);
    });
}

function updateHotspotText(id, text) {
    const hotspot = hotspots.find(h => h.id === id);
    if (hotspot) {
        hotspot.text = text;
        previewViewer.removeHotSpot(id);
        addHotspotToViewer(hotspot);
    }
}

function updateHotspotImage(id, input) {
    const file = input.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const hotspot = hotspots.find(h => h.id === id);
            if (hotspot) {
                hotspot.targetImage = e.target.result;
                alert('Imagem adicionada ao ponto com sucesso!');
            }
        };
        reader.readAsDataURL(file);
    }
}

function removeHotspot(id) {
    hotspots = hotspots.filter(h => h.id !== id);
    if (previewViewer) {
        previewViewer.removeHotSpot(id);
    }
    updateHotspotsList();
}

function hideImagePreview() {
    document.getElementById('imagePreview').style.display = 'none';
    if (previewViewer) {
        previewViewer.destroy();
        previewViewer = null;
    }
    hotspots = [];
    addingHotspot = false;
}

function logout() {
    if (viewer) {
        viewer.destroy();
        viewer = null;
    }
    
    if (previewViewer) {
        previewViewer.destroy();
        previewViewer = null;
    }
    
    document.getElementById('viewerContainer').style.display = 'none';
    document.getElementById('adminPanel').style.display = 'none';
    document.getElementById('loginContainer').style.display = 'flex';
    document.getElementById('loginForm').reset();
    document.getElementById('adminForm').reset();
    document.getElementById('errorMessage').textContent = '';
    document.getElementById('modeToggle').checked = false;
    hideImagePreview();
    showUserMode();
}