# Guía de Estilos - Sistema de Diseño

## Introducción

Este documento describe el sistema de estilos centralizado utilizado en la aplicación de báscula. El sistema está diseñado para mantener consistencia visual, facilitar el mantenimiento y permitir la reutilización en otros proyectos PyQt6.

## Arquitectura del Sistema

El sistema de estilos está centralizado en la clase `StyleManager` ubicada en `ui/styles_manager.py`. Esta clase proporciona:

- Paleta de colores unificada
- Métodos estáticos para generar estilos de componentes
- Consistencia visual en toda la aplicación
- Fácil mantenimiento y actualización

## Paleta de Colores

### Colores Base

```python
COLORS = {
    # Fondos
    'background': '#0A0E14',      # Fondo principal oscuro
    'panel': '#1A1F2E',           # Paneles y tarjetas
    'secondary': '#2D3748',       # Elementos secundarios
    'input_bg': '#2D3748',        # Fondo de inputs
    'input_focus': '#374151',     # Fondo de inputs con foco
    
    # Bordes
    'border': '#3D4A5C',          # Bordes generales
    
    # Colores de Acción
    'primary': '#5B8DEF',         # Azul principal
    'primary_hover': '#7BA5F5',   # Azul hover
    'primary_pressed': '#4A7DD9', # Azul presionado
    
    # Estados
    'success': '#10B981',         # Verde éxito
    'success_light': '#34D399',   # Verde claro
    'warning': '#F59E0B',         # Naranja advertencia
    'error': '#EF4444',           # Rojo error
    
    # Textos
    'text_primary': '#F8FAFC',    # Texto principal (blanco)
    'text_secondary': '#94A3B8',  # Texto secundario (gris claro)
    'text_muted': '#64748B',      # Texto deshabilitado (gris oscuro)
}
```

### Uso de Colores

- **background**: Fondo principal de la aplicación
- **panel**: Contenedores, tarjetas, secciones
- **primary**: Botones principales, enlaces, elementos interactivos
- **success**: Confirmaciones, estados positivos
- **warning**: Alertas, información importante
- **error**: Errores, validaciones fallidas
- **text_primary**: Títulos, texto importante
- **text_secondary**: Subtítulos, texto descriptivo

## Componentes

### 1. Paneles y Contenedores

#### Panel Principal
```python
StyleManager.get_panel_style()
```

Características:
- Fondo: `panel` (#1A1F2E)
- Borde: 2px sólido `border` (#3D4A5C)
- Radio: 16px
- Uso: Contenedores principales, secciones

Ejemplo de uso:
```python
panel = QFrame()
panel.setStyleSheet(StyleManager.get_panel_style())
```

#### Header/Encabezado
```python
StyleManager.get_header_style()
```

Características:
- Idéntico al panel principal
- Uso: Encabezados de secciones

#### Panel de Información
```python
StyleManager.get_info_panel_style()
```

Características:
- Fondo: `secondary` (#2D3748)
- Borde: 2px sólido `border`
- Radio: 12px
- Uso: Información secundaria, estadísticas

### 2. Campos de Entrada

#### Input de Texto (QLineEdit)
```python
StyleManager.get_input_style()
```

Características:
- Fondo: `input_bg` (#2D3748)
- Borde: 2px sólido `primary` (#5B8DEF)
- Radio: 12px
- Padding: 12px 16px
- Altura mínima: 20px
- Font: 11pt
- Estados:
  - Focus: Borde `primary_hover`, fondo `input_focus`

Ejemplo de uso:
```python
input_field = QLineEdit()
input_field.setStyleSheet(StyleManager.get_input_style())
input_field.setPlaceholderText("Ingrese texto...")
```

#### ComboBox (Selector)
```python
StyleManager.get_combo_style()
```

Características:
- Similar a QLineEdit
- Flecha personalizada
- Dropdown con fondo `input_bg`
- Selección con fondo `primary`

Ejemplo de uso:
```python
combo = QComboBox()
combo.setStyleSheet(StyleManager.get_combo_style())
combo.addItems(["Opción 1", "Opción 2"])
```

### 3. Botones

#### Botón Primario
```python
StyleManager.get_primary_button_style()
```

Características:
- Fondo: `primary` (#5B8DEF)
- Color texto: blanco
- Sin borde
- Radio: 12px
- Padding: 14px 28px
- Altura mínima: 44px
- Font: 11pt bold
- Estados:
  - Hover: `primary_hover`
  - Pressed: `primary_pressed`
  - Disabled: `secondary` con texto `text_muted`

Ejemplo de uso:
```python
btn_guardar = QPushButton("Guardar")
btn_guardar.setStyleSheet(StyleManager.get_primary_button_style())
```

#### Botón Secundario
```python
StyleManager.get_secondary_button_style()
```

Características:
- Fondo: `secondary` (#2D3748)
- Borde: 2px sólido `primary`
- Color texto: blanco
- Hover: Fondo cambia a `primary`

Ejemplo de uso:
```python
btn_cancelar = QPushButton("Cancelar")
btn_cancelar.setStyleSheet(StyleManager.get_secondary_button_style())
```

#### Botón Outline
```python
StyleManager.get_outline_button_style()
```

Características:
- Fondo: `panel` (#1A1F2E)
- Borde: 2px sólido `primary`
- Color texto: `text_primary`
- Padding: 12px 24px
- Ancho mínimo: 100px
- Hover: Fondo `secondary`, borde `primary_hover`

Ejemplo de uso:
```python
btn_volver = QPushButton("Volver")
btn_volver.setStyleSheet(StyleManager.get_outline_button_style())
```

### 4. Textos y Labels

#### Título
```python
StyleManager.get_title_style(size='16pt', color='primary')
```

Parámetros:
- `size`: Tamaño de fuente (default: '16pt')
- `color`: Color del texto (default: 'primary')

Ejemplo de uso:
```python
titulo = QLabel("Dashboard")
titulo.setStyleSheet(StyleManager.get_title_style(size='20pt', color='primary'))
```

#### Label Normal
```python
StyleManager.get_label_style(size='11pt', color='text_primary', bold=False)
```

Parámetros:
- `size`: Tamaño de fuente (default: '11pt')
- `color`: Color del texto (default: 'text_primary')
- `bold`: Negrita (default: False)

Ejemplo de uso:
```python
label = QLabel("Peso Total:")
label.setStyleSheet(StyleManager.get_label_style(size='12pt', bold=True))
```

#### Texto Informativo
```python
StyleManager.get_info_text_style(size='10pt', color='text_secondary')
```

Parámetros:
- `size`: Tamaño de fuente (default: '10pt')
- `color`: Color del texto (default: 'text_secondary')

Ejemplo de uso:
```python
info = QLabel("Última actualización: 10:30 AM")
info.setStyleSheet(StyleManager.get_info_text_style())
```

#### Texto de Peso
```python
StyleManager.get_weight_text_style(size='28pt')
```

Características:
- Font: Bold, tamaño grande (default: 28pt)
- Color: blanco
- Uso: Displays de peso, números grandes

Ejemplo de uso:
```python
peso_label = QLabel("1250.5 kg")
peso_label.setStyleSheet(StyleManager.get_weight_text_style(size='32pt'))
```

#### Label Limpio
```python
StyleManager.get_clean_label_style()
```

Características:
- Sin fondo, sin bordes, sin padding
- Uso: Labels dentro de otros contenedores

### 5. Displays Especiales

#### Display de Peso
```python
StyleManager.get_weight_display_style(color='primary')
```

Parámetros:
- `color`: Color base (default: 'primary')
  - Opciones: 'primary', 'success', 'warning', 'error'

Características:
- Fondo: Color especificado
- Borde: 2px sólido (versión light del color)
- Radio: 12px

Ejemplo de uso:
```python
peso_frame = QFrame()
peso_frame.setStyleSheet(StyleManager.get_weight_display_style(color='success'))
```

#### Área de Scroll
```python
StyleManager.get_scroll_area_style()
```

Características:
- Sin borde
- Fondo transparente

Ejemplo de uso:
```python
scroll = QScrollArea()
scroll.setStyleSheet(StyleManager.get_scroll_area_style())
```

## Guía de Implementación

### Paso 1: Copiar StyleManager

1. Copia el archivo `ui/styles_manager.py` a tu proyecto
2. Ajusta la paleta de colores según tu diseño
3. Importa en tus vistas:

```python
from ui.styles_manager import StyleManager
```

### Paso 2: Aplicar Estilos Globales

En tu archivo principal de aplicación:

```python
from PyQt6.QtWidgets import QApplication
from ui.styles_manager import StyleManager

app = QApplication(sys.argv)

# Estilo global de la aplicación
app.setStyleSheet(f"""
    QMainWindow {{
        background-color: {StyleManager.COLORS['background']};
    }}
    QWidget {{
        color: {StyleManager.COLORS['text_primary']};
        font-family: 'Segoe UI', Arial, sans-serif;
    }}
""")
```

### Paso 3: Aplicar Estilos a Componentes

```python
# Crear componentes
titulo = QLabel("Mi Aplicación")
input_nombre = QLineEdit()
btn_guardar = QPushButton("Guardar")
panel = QFrame()

# Aplicar estilos
titulo.setStyleSheet(StyleManager.get_title_style(size='24pt'))
input_nombre.setStyleSheet(StyleManager.get_input_style())
btn_guardar.setStyleSheet(StyleManager.get_primary_button_style())
panel.setStyleSheet(StyleManager.get_panel_style())
```

### Paso 4: Crear Layouts Consistentes

```python
def crear_formulario(self):
    layout = QVBoxLayout()
    
    # Título
    titulo = QLabel("Formulario de Registro")
    titulo.setStyleSheet(StyleManager.get_title_style(size='18pt'))
    layout.addWidget(titulo)
    
    # Campo de entrada
    label = QLabel("Nombre:")
    label.setStyleSheet(StyleManager.get_label_style(bold=True))
    input_field = QLineEdit()
    input_field.setStyleSheet(StyleManager.get_input_style())
    
    layout.addWidget(label)
    layout.addWidget(input_field)
    
    # Botones
    btn_layout = QHBoxLayout()
    btn_guardar = QPushButton("Guardar")
    btn_guardar.setStyleSheet(StyleManager.get_primary_button_style())
    btn_cancelar = QPushButton("Cancelar")
    btn_cancelar.setStyleSheet(StyleManager.get_secondary_button_style())
    
    btn_layout.addWidget(btn_guardar)
    btn_layout.addWidget(btn_cancelar)
    layout.addLayout(btn_layout)
    
    return layout
```

## Mejores Prácticas

### 1. Consistencia

- Usa siempre los métodos de StyleManager en lugar de estilos inline
- Mantén la paleta de colores centralizada
- No mezcles estilos personalizados con los del sistema

### 2. Jerarquía Visual

- Títulos: 16pt-24pt, color `primary` o `text_primary`
- Subtítulos: 12pt-14pt, bold
- Texto normal: 11pt
- Texto secundario: 10pt, color `text_secondary`

### 3. Espaciado

- Padding de botones: 14px 28px
- Padding de inputs: 12px 16px
- Margin entre secciones: 20px
- Margin entre elementos: 10px

### 4. Bordes y Radios

- Paneles grandes: radio 16px
- Elementos interactivos: radio 12px
- Bordes: 2px sólido

### 5. Estados Interactivos

Siempre define estados para elementos interactivos:
- Normal
- Hover
- Pressed/Active
- Disabled

### 6. Accesibilidad

- Contraste mínimo: 4.5:1 para texto normal
- Contraste mínimo: 3:1 para texto grande
- Tamaño mínimo de botones: 44px altura
- Áreas clicables: mínimo 44x44px

## Personalización

### Cambiar Paleta de Colores

Para adaptar a tu marca:

```python
class StyleManager:
    COLORS = {
        'background': '#TU_COLOR',
        'panel': '#TU_COLOR',
        'primary': '#TU_COLOR_MARCA',
        # ... resto de colores
    }
```

### Crear Nuevos Estilos

Sigue el patrón existente:

```python
@staticmethod
def get_mi_nuevo_estilo():
    """Descripción del estilo"""
    return f"""
        QWidget {{
            background-color: {StyleManager.COLORS['panel']};
            border: 2px solid {StyleManager.COLORS['border']};
            border-radius: 12px;
        }}
    """
```

### Extender Funcionalidad

Para estilos con parámetros:

```python
@staticmethod
def get_badge_style(color='primary', size='small'):
    """Estilo para badges/etiquetas"""
    bg_color = StyleManager.COLORS.get(color, StyleManager.COLORS['primary'])
    padding = '4px 8px' if size == 'small' else '8px 16px'
    
    return f"""
        QLabel {{
            background-color: {bg_color};
            color: white;
            border-radius: 8px;
            padding: {padding};
            font-weight: bold;
        }}
    """
```

## Ejemplos Completos

### Ejemplo 1: Formulario de Login

```python
from PyQt6.QtWidgets import QWidget, QVBoxLayout, QLabel, QLineEdit, QPushButton
from ui.styles_manager import StyleManager

class LoginView(QWidget):
    def __init__(self):
        super().__init__()
        self.init_ui()
    
    def init_ui(self):
        layout = QVBoxLayout()
        
        # Título
        titulo = QLabel("Iniciar Sesión")
        titulo.setStyleSheet(StyleManager.get_title_style(size='24pt'))
        titulo.setAlignment(Qt.AlignmentFlag.AlignCenter)
        layout.addWidget(titulo)
        
        # Usuario
        label_user = QLabel("Usuario:")
        label_user.setStyleSheet(StyleManager.get_label_style(bold=True))
        input_user = QLineEdit()
        input_user.setStyleSheet(StyleManager.get_input_style())
        input_user.setPlaceholderText("Ingrese su usuario")
        
        layout.addWidget(label_user)
        layout.addWidget(input_user)
        
        # Contraseña
        label_pass = QLabel("Contraseña:")
        label_pass.setStyleSheet(StyleManager.get_label_style(bold=True))
        input_pass = QLineEdit()
        input_pass.setStyleSheet(StyleManager.get_input_style())
        input_pass.setEchoMode(QLineEdit.EchoMode.Password)
        input_pass.setPlaceholderText("Ingrese su contraseña")
        
        layout.addWidget(label_pass)
        layout.addWidget(input_pass)
        
        # Botón
        btn_login = QPushButton("Ingresar")
        btn_login.setStyleSheet(StyleManager.get_primary_button_style())
        layout.addWidget(btn_login)
        
        self.setLayout(layout)
```

### Ejemplo 2: Tarjeta de Estadísticas

```python
def crear_tarjeta_estadistica(self, titulo, valor, color='primary'):
    """Crea una tarjeta para mostrar estadísticas"""
    frame = QFrame()
    frame.setStyleSheet(StyleManager.get_panel_style())
    
    layout = QVBoxLayout(frame)
    
    # Título
    label_titulo = QLabel(titulo)
    label_titulo.setStyleSheet(StyleManager.get_label_style(
        size='10pt', 
        color='text_secondary'
    ))
    label_titulo.setAlignment(Qt.AlignmentFlag.AlignCenter)
    
    # Valor
    label_valor = QLabel(str(valor))
    label_valor.setStyleSheet(StyleManager.get_title_style(
        size='28pt', 
        color=color
    ))
    label_valor.setAlignment(Qt.AlignmentFlag.AlignCenter)
    
    layout.addWidget(label_titulo)
    layout.addWidget(label_valor)
    
    return frame
```

### Ejemplo 3: Tabla con Estilos

```python
from PyQt6.QtWidgets import QTableWidget

def aplicar_estilo_tabla(tabla: QTableWidget):
    """Aplica estilos consistentes a una tabla"""
    tabla.setStyleSheet(f"""
        QTableWidget {{
            background-color: {StyleManager.COLORS['panel']};
            border: 2px solid {StyleManager.COLORS['border']};
            border-radius: 12px;
            gridline-color: {StyleManager.COLORS['border']};
        }}
        QTableWidget::item {{
            color: {StyleManager.COLORS['text_primary']};
            padding: 8px;
        }}
        QTableWidget::item:selected {{
            background-color: {StyleManager.COLORS['primary']};
            color: white;
        }}
        QHeaderView::section {{
            background-color: {StyleManager.COLORS['secondary']};
            color: {StyleManager.COLORS['text_primary']};
            padding: 10px;
            border: none;
            font-weight: bold;
        }}
    """)
```

## Troubleshooting

### Problema: Estilos no se aplican

Solución:
- Verifica que estés usando `setStyleSheet()` correctamente
- Asegúrate de que StyleManager esté importado
- Revisa que no haya estilos conflictivos en widgets padres

### Problema: Colores no se ven bien

Solución:
- Ajusta la paleta de colores en `COLORS`
- Verifica el contraste entre texto y fondo
- Prueba en diferentes monitores/configuraciones

### Problema: Bordes no se muestran en labels

Solución:
- Usa `get_clean_label_style()` para labels sin bordes
- O fuerza bordes con `border: 0px solid transparent;`

## Conclusión

Este sistema de estilos proporciona:
- Consistencia visual en toda la aplicación
- Fácil mantenimiento y actualización
- Reutilización en múltiples proyectos
- Diseño profesional y moderno
- Accesibilidad mejorada

Para más información o soporte, consulta la documentación de PyQt6 en: https://www.riverbankcomputing.com/static/Docs/PyQt6/
