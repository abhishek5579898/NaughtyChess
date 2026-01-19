from PIL import Image, ImageDraw, ImageFont
import os

# Create icons directory if it doesn't exist
icons_dir = 'assets/icons'
os.makedirs(icons_dir, exist_ok=True)

# Define sizes
sizes = [72, 96, 128, 144, 152, 192, 384, 512]

for size in sizes:
    # Create image with gradient background
    img = Image.new('RGB', (size, size), color='#0a0a0a')
    draw = ImageDraw.Draw(img)
    
    # Draw rounded rectangle background
    padding = int(size * 0.1)
    
    # Draw chess king shape (simplified)
    center_x, center_y = size // 2, size // 2
    king_width = int(size * 0.6)
    king_height = int(size * 0.7)
    
    # King body (trapezoid shape)
    body_points = [
        (center_x - king_width // 3, center_y + king_height // 3),
        (center_x - king_width // 4, center_y - king_height // 4),
        (center_x + king_width // 4, center_y - king_height // 4),
        (center_x + king_width // 3, center_y + king_height // 3),
    ]
    draw.polygon(body_points, fill='#f59e0b', outline='#ffffff')
    
    # Crown circles
    crown_y = center_y - int(king_height * 0.35)
    circle_radius = int(size * 0.06)
    for offset in [-king_width // 5, 0, king_width // 5]:
        draw.ellipse([
            center_x + offset - circle_radius,
            crown_y - circle_radius,
            center_x + offset + circle_radius,
            crown_y + circle_radius
        ], fill='#f59e0b', outline='#ffffff')
    
    # Cross on top
    cross_size = int(size * 0.08)
    cross_y = crown_y - int(size * 0.12)
    # Vertical part
    draw.rectangle([
        center_x - cross_size // 6,
        cross_y - cross_size,
        center_x + cross_size // 6,
        cross_y + cross_size // 3
    ], fill='#ffffff')
    # Horizontal part
    draw.rectangle([
        center_x - cross_size // 2,
        cross_y - cross_size // 3,
        center_x + cross_size // 2,
        cross_y
    ], fill='#ffffff')
    
    # Try to add text "NC" at bottom
    try:
        font = ImageFont.truetype("arial.ttf", int(size * 0.15))
    except:
        font = ImageFont.load_default()
    
    text = "NC"
    # Get text bounding box
    bbox = draw.textbbox((0, 0), text, font=font)
    text_width = bbox[2] - bbox[0]
    text_height = bbox[3] - bbox[1]
    text_x = (size - text_width) // 2
    text_y = int(size * 0.8)
    draw.text((text_x, text_y), text, fill='#f59e0b', font=font)
    
    # Save
    filename = f'{icons_dir}/icon-{size}x{size}.png'
    img.save(filename, 'PNG')
    print(f'Created {filename}')

print('All icons created successfully!')
