import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './LogoTickerPage.css';

interface Logo {
  id: string;
  type: 'image' | 'text';
  url?: string;
  text?: string;
  textColor?: string;
  fontSize?: number;
  fontWeight?: string;
  link?: string;
}

interface Settings {
  speed: number;
  logoSize: number;
  spacing: number;
  logoSizeMobile: number;
  spacingMobile: number;
  bgColor: string;
  bgType: 'solid' | 'gradient';
  gradientColor1: string;
  gradientColor2: string;
  gradientDirection: number;
  cornerStyle: string;
  cornerRadius: number;
  logoColorScheme: 'original' | 'grayscale';
  openInNewTab: boolean;
}

const LogoTickerPage: React.FC = () => {
  const navigate = useNavigate();
  const [showTemplates, setShowTemplates] = useState(true);
  const [activeTab, setActiveTab] = useState<'content' | 'layout' | 'style'>('content');
  const [logos, setLogos] = useState<Logo[]>([]);
  const [settings, setSettings] = useState<Settings>({
    speed: 20,
    logoSize: 60,
    spacing: 60,
    logoSizeMobile: 40,
    spacingMobile: 40,
    bgColor: '#ffffff',
    bgType: 'solid',
    gradientColor1: '#3498db',
    gradientColor2: '#9b59b6',
    gradientDirection: 90,
    cornerStyle: '0',
    cornerRadius: 0,
    logoColorScheme: 'original',
    openInNewTab: true
  });

  const gradientPresets = [
    { angle: 248, color1: '#3d48e4', color2: '#ee4975' },
    { angle: 248, color1: '#ff4f4f', color2: '#cb6cff' },
    { angle: 248, color1: '#ffb100', color2: '#ffef91' },
    { angle: 248, color1: '#198a3f', color2: '#669945' },
    { angle: 292, color1: '#526ecb', color2: '#32418d' },
    { angle: 248, color1: '#08747f', color2: '#27a590' },
    { angle: 248, color1: '#2bb1b2', color2: '#2553b3' },
    { angle: 248, color1: '#d9354d', color2: '#d99717' },
    { angle: 248, color1: '#f7f9fc', color2: '#e4e5ea' },
    { angle: 248, color1: '#707b8c', color2: '#4e5565' },
    { angle: 248, color1: '#52545a', color2: '#111111' }
  ];

  const applyTemplate = (templateId: string) => {
    if (templateId === 'colorful') {
      const defaultLogos: Logo[] = [
        { id: '1', type: 'image', url: createPlaceholderLogo('LOGO 1', '#3498db') },
        { id: '2', type: 'image', url: createPlaceholderLogo('LOGO 2', '#e74c3c') },
        { id: '3', type: 'image', url: createPlaceholderLogo('LOGO 3', '#2ecc71') },
        { id: '4', type: 'image', url: createPlaceholderLogo('LOGO 4', '#f39c12') },
        { id: '5', type: 'image', url: createPlaceholderLogo('LOGO 5', '#9b59b6') },
        { id: '6', type: 'image', url: createPlaceholderLogo('LOGO 6', '#1abc9c') }
      ];
      setLogos(defaultLogos);
      setSettings({
        speed: 20,
        logoSize: 60,
        spacing: 60,
        logoSizeMobile: 40,
        spacingMobile: 40,
        bgColor: '#ffffff',
        bgType: 'solid',
        gradientColor1: '#3498db',
        gradientColor2: '#9b59b6',
        gradientDirection: 90,
        cornerStyle: '0',
        cornerRadius: 0,
        logoColorScheme: 'original',
        openInNewTab: true
      });
    } else if (templateId === 'gradient') {
      const gradientLogos: Logo[] = [
        { id: '1', type: 'image', url: createPlaceholderLogo('BRAND 1', '#ffffff') },
        { id: '2', type: 'image', url: createPlaceholderLogo('BRAND 2', '#ffffff') },
        { id: '3', type: 'image', url: createPlaceholderLogo('BRAND 3', '#ffffff') },
        { id: '4', type: 'image', url: createPlaceholderLogo('BRAND 4', '#ffffff') },
        { id: '5', type: 'image', url: createPlaceholderLogo('BRAND 5', '#ffffff') }
      ];
      setLogos(gradientLogos);
      setSettings({
        speed: 25,
        logoSize: 70,
        spacing: 80,
        logoSizeMobile: 50,
        spacingMobile: 50,
        bgColor: '#ffffff',
        bgType: 'gradient',
        gradientColor1: '#3d48e4',
        gradientColor2: '#ee4975',
        gradientDirection: 248,
        cornerStyle: '8',
        cornerRadius: 0,
        logoColorScheme: 'original',
        openInNewTab: true
      });
    } else if (templateId === 'dark') {
      const darkLogos: Logo[] = [
        { id: '1', type: 'image', url: createPlaceholderLogo('TECH', '#10b981') },
        { id: '2', type: 'image', url: createPlaceholderLogo('START', '#3b82f6') },
        { id: '3', type: 'image', url: createPlaceholderLogo('INNOV', '#8b5cf6') },
        { id: '4', type: 'image', url: createPlaceholderLogo('CLOUD', '#06b6d4') },
        { id: '5', type: 'image', url: createPlaceholderLogo('AI PRO', '#f59e0b') },
        { id: '6', type: 'image', url: createPlaceholderLogo('CODE', '#ec4899') }
      ];
      setLogos(darkLogos);
      setSettings({
        speed: 30,
        logoSize: 65,
        spacing: 70,
        logoSizeMobile: 45,
        spacingMobile: 45,
        bgColor: '#1e1e1e',
        bgType: 'solid',
        gradientColor1: '#3498db',
        gradientColor2: '#9b59b6',
        gradientDirection: 90,
        cornerStyle: '8',
        cornerRadius: 0,
        logoColorScheme: 'original',
        openInNewTab: true
      });
    } else if (templateId === 'minimal') {
      const minimalLogos: Logo[] = [
        { id: '1', type: 'image', url: createPlaceholderLogo('BRAND', '#333333') },
        { id: '2', type: 'image', url: createPlaceholderLogo('STUDIO', '#333333') },
        { id: '3', type: 'image', url: createPlaceholderLogo('AGENCY', '#333333') },
        { id: '4', type: 'image', url: createPlaceholderLogo('DESIGN', '#333333') }
      ];
      setLogos(minimalLogos);
      setSettings({
        speed: 18,
        logoSize: 55,
        spacing: 90,
        logoSizeMobile: 40,
        spacingMobile: 60,
        bgColor: '#f5f5f5',
        bgType: 'solid',
        gradientColor1: '#3498db',
        gradientColor2: '#9b59b6',
        gradientDirection: 90,
        cornerStyle: '0',
        cornerRadius: 0,
        logoColorScheme: 'grayscale',
        openInNewTab: true
      });
    }
    setShowTemplates(false);
  };

  useEffect(() => {
    // Load default logos only if not showing templates
    if (!showTemplates && logos.length === 0) {
      const defaultLogos: Logo[] = [
        { id: '1', type: 'image', url: createPlaceholderLogo('LOGO 1', '#3498db') },
        { id: '2', type: 'image', url: createPlaceholderLogo('LOGO 2', '#e74c3c') },
        { id: '3', type: 'image', url: createPlaceholderLogo('LOGO 3', '#2ecc71') },
        { id: '4', type: 'image', url: createPlaceholderLogo('LOGO 4', '#f39c12') },
        { id: '5', type: 'image', url: createPlaceholderLogo('LOGO 5', '#9b59b6') },
        { id: '6', type: 'image', url: createPlaceholderLogo('LOGO 6', '#1abc9c') }
      ];
      setLogos(defaultLogos);
    }
  }, [showTemplates, logos.length]);

  const createPlaceholderLogo = (text: string, color: string): string => {
    const canvas = document.createElement('canvas');
    canvas.width = 200;
    canvas.height = 80;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 200, 80);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 100, 40);

    return canvas.toDataURL();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach(file => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (event) => {
          const newLogo: Logo = {
            id: Date.now().toString() + Math.random(),
            type: 'image',
            url: event.target?.result as string
          };
          setLogos(prev => [...prev, newLogo]);
        };
        reader.readAsDataURL(file);
      }
    });
  };

  const addTextItem = () => {
    const newTextItem: Logo = {
      id: Date.now().toString() + Math.random(),
      type: 'text',
      text: 'Sample Text',
      textColor: '#000000',
      fontSize: 24,
      fontWeight: 'bold'
    };
    setLogos(prev => [...prev, newTextItem]);
  };

  const updateTextItem = (id: string, field: string, value: string | number) => {
    setLogos(prev => prev.map(logo =>
      logo.id === id ? { ...logo, [field]: value } : logo
    ));
  };

  const removeLogo = (id: string) => {
    setLogos(prev => prev.filter(logo => logo.id !== id));
  };

  const updateLogoLink = (id: string, link: string) => {
    setLogos(prev => prev.map(logo =>
      logo.id === id ? { ...logo, link } : logo
    ));
  };

  const resetToDefaults = () => {
    if (window.confirm('Reset to default logos and settings?')) {
      const defaultLogos: Logo[] = [
        { id: '1', type: 'image', url: createPlaceholderLogo('LOGO 1', '#3498db') },
        { id: '2', type: 'image', url: createPlaceholderLogo('LOGO 2', '#e74c3c') },
        { id: '3', type: 'image', url: createPlaceholderLogo('LOGO 3', '#2ecc71') },
        { id: '4', type: 'image', url: createPlaceholderLogo('LOGO 4', '#f39c12') },
        { id: '5', type: 'image', url: createPlaceholderLogo('LOGO 5', '#9b59b6') },
        { id: '6', type: 'image', url: createPlaceholderLogo('LOGO 6', '#1abc9c') }
      ];
      setLogos(defaultLogos);
      setSettings({
        speed: 20,
        logoSize: 60,
        spacing: 60,
        logoSizeMobile: 40,
        spacingMobile: 40,
        bgColor: '#ffffff',
        bgType: 'solid',
        gradientColor1: '#3498db',
        gradientColor2: '#9b59b6',
        gradientDirection: 90,
        cornerStyle: '0',
        cornerRadius: 0,
        logoColorScheme: 'original',
        openInNewTab: true
      });
    }
  };

  const generateEmbedCode = (): string => {
    const cornerRadius = settings.cornerStyle === 'custom' ? settings.cornerRadius : settings.cornerStyle;
    const background = settings.bgType === 'gradient'
      ? `linear-gradient(${settings.gradientDirection}deg, ${settings.gradientColor1}, ${settings.gradientColor2})`
      : settings.bgColor;

    const filterStyle = settings.logoColorScheme === 'grayscale' ? 'grayscale(100%)' : 'none';
    const targetAttr = settings.openInNewTab ? ' target="_blank" rel="noopener noreferrer"' : '';

    // Generate items HTML (duplicated for infinite scroll)
    const itemsHtml = [...logos, ...logos].map(logo => {
      if (logo.type === 'image') {
        const imgTag = `<img src="${logo.url}" alt="Logo" style="height: ${settings.logoSize}px; width: auto; object-fit: contain; margin-right: ${settings.spacing}px; filter: ${filterStyle}; transition: all 0.3s;${logo.link ? ' cursor: pointer;' : ''}">`;
        return logo.link
          ? `<a href="${logo.link}"${targetAttr} style="display: inline-block; text-decoration: none;">${imgTag}</a>`
          : `<div style="display: inline-block;">${imgTag}</div>`;
      } else {
        const textTag = `<span style="font-size: ${logo.fontSize}px; font-weight: ${logo.fontWeight}; color: ${logo.textColor}; white-space: nowrap; display: inline-flex; align-items: center; height: ${settings.logoSize}px; margin-right: ${settings.spacing}px;${logo.link ? ' cursor: pointer;' : ''}">${logo.text}</span>`;
        return logo.link
          ? `<a href="${logo.link}"${targetAttr} style="display: inline-block; text-decoration: none;">${textTag}</a>`
          : `<div style="display: inline-block;">${textTag}</div>`;
      }
    }).join('');

    return `<!-- Logo Ticker Widget -->
<div id="logo-ticker-container" style="background: ${background}; border-radius: ${cornerRadius}px; overflow: hidden; position: relative; width: 100%;">
  <div id="logo-ticker-track" style="display: flex; width: max-content; animation: ticker-scroll ${settings.speed}s linear infinite; padding: 40px 0;" onmouseenter="this.style.animationPlayState='paused'" onmouseleave="this.style.animationPlayState='running'">
    ${itemsHtml}
  </div>
</div>
<style>
  @keyframes ticker-scroll {
    0% { transform: translateX(0); }
    100% { transform: translateX(-50%); }
  }
  @media (max-width: 768px) {
    #logo-ticker-container img, #logo-ticker-container span {
      height: ${settings.logoSizeMobile}px !important;
      margin-right: ${settings.spacingMobile}px !important;
    }
  }
</style>`;
  };

  const copyEmbedCode = () => {
    const code = generateEmbedCode();
    navigator.clipboard.writeText(code).then(() => {
      alert('Embed code copied to clipboard!');
    });
  };

  const getBackground = () => {
    if (settings.bgType === 'gradient') {
      return `linear-gradient(${settings.gradientDirection}deg, ${settings.gradientColor1}, ${settings.gradientColor2})`;
    }
    return settings.bgColor;
  };

  const getBorderRadius = () => {
    if (settings.cornerStyle === 'custom') {
      return settings.cornerRadius + 'px';
    }
    return settings.cornerStyle + 'px';
  };

  if (showTemplates) {
    return (
      <div className="templates-page">
        <div className="templates-header">
          <button className="back-btn-templates" onClick={() => navigate('/')}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Back to Home
          </button>
          <h1>Choose a Template</h1>
          <p>Select a pre-designed template to get started quickly</p>
        </div>

        <div className="templates-grid">
          <div className="template-card" onClick={() => applyTemplate('colorful')}>
            <div className="template-preview">
              <div className="template-ticker-demo" style={{ background: '#ffffff' }}>
                <div className="template-ticker-track">
                  <div style={{ background: '#3498db', width: '80px', height: '32px', borderRadius: '4px' }}></div>
                  <div style={{ background: '#e74c3c', width: '80px', height: '32px', borderRadius: '4px' }}></div>
                  <div style={{ background: '#2ecc71', width: '80px', height: '32px', borderRadius: '4px' }}></div>
                  <div style={{ background: '#f39c12', width: '80px', height: '32px', borderRadius: '4px' }}></div>
                </div>
              </div>
              <div className="template-overlay">
                <button className="template-select-btn">Use Template</button>
              </div>
            </div>
            <div className="template-info">
              <h3>Colorful Showcase</h3>
              <p>Vibrant multi-colored logos on clean white background</p>
            </div>
          </div>

          <div className="template-card" onClick={() => applyTemplate('gradient')}>
            <div className="template-preview">
              <div className="template-ticker-demo" style={{ background: 'linear-gradient(248deg, #3d48e4, #ee4975)' }}>
                <div className="template-ticker-track">
                  <div style={{ background: '#ffffff', width: '80px', height: '32px', borderRadius: '4px' }}></div>
                  <div style={{ background: '#ffffff', width: '80px', height: '32px', borderRadius: '4px' }}></div>
                  <div style={{ background: '#ffffff', width: '80px', height: '32px', borderRadius: '4px' }}></div>
                </div>
              </div>
              <div className="template-overlay">
                <button className="template-select-btn">Use Template</button>
              </div>
            </div>
            <div className="template-info">
              <h3>Gradient Modern</h3>
              <p>Bold gradient background with white logos</p>
            </div>
          </div>

          <div className="template-card" onClick={() => applyTemplate('dark')}>
            <div className="template-preview">
              <div className="template-ticker-demo" style={{ background: '#1e1e1e' }}>
                <div className="template-ticker-track">
                  <div style={{ background: '#10b981', width: '80px', height: '32px', borderRadius: '4px' }}></div>
                  <div style={{ background: '#3b82f6', width: '80px', height: '32px', borderRadius: '4px' }}></div>
                  <div style={{ background: '#8b5cf6', width: '80px', height: '32px', borderRadius: '4px' }}></div>
                </div>
              </div>
              <div className="template-overlay">
                <button className="template-select-btn">Use Template</button>
              </div>
            </div>
            <div className="template-info">
              <h3>Dark Tech</h3>
              <p>Dark background with tech-inspired neon accents</p>
            </div>
          </div>

          <div className="template-card" onClick={() => applyTemplate('minimal')}>
            <div className="template-preview">
              <div className="template-ticker-demo" style={{ background: '#f5f5f5' }}>
                <div className="template-ticker-track">
                  <div style={{ background: '#d0d0d0', width: '80px', height: '32px', borderRadius: '4px' }}></div>
                  <div style={{ background: '#d0d0d0', width: '80px', height: '32px', borderRadius: '4px' }}></div>
                  <div style={{ background: '#d0d0d0', width: '80px', height: '32px', borderRadius: '4px' }}></div>
                </div>
              </div>
              <div className="template-overlay">
                <button className="template-select-btn">Use Template</button>
              </div>
            </div>
            <div className="template-info">
              <h3>Minimal Grayscale</h3>
              <p>Clean minimalist design with grayscale aesthetic</p>
            </div>
          </div>

          <div className="template-card" onClick={() => setShowTemplates(false)}>
            <div className="template-preview blank-template">
              <svg width="80" height="80" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4"/>
                <path d="M12 8v8M8 12h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
              <div className="template-overlay">
                <button className="template-select-btn">Start Blank</button>
              </div>
            </div>
            <div className="template-info">
              <h3>Blank Canvas</h3>
              <p>Start from scratch with a blank template</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="logo-ticker-container">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1>Logo Showcase</h1>
          <button className="home-btn" onClick={() => navigate('/')}>
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M9.293 2.293a1 1 0 011.414 0l7 7A1 1 0 0117 11h-1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-3a1 1 0 00-1-1H9a1 1 0 00-1 1v3a1 1 0 01-1 1H5a1 1 0 01-1-1v-6H3a1 1 0 01-.707-1.707l7-7z"/>
            </svg>
            Home
          </button>
        </div>

        <div className="tab-navigation">
          <button
            className={`tab-nav-btn ${activeTab === 'content' ? 'active' : ''}`}
            onClick={() => setActiveTab('content')}
          >
            Content
          </button>
          <button
            className={`tab-nav-btn ${activeTab === 'layout' ? 'active' : ''}`}
            onClick={() => setActiveTab('layout')}
          >
            Layout
          </button>
          <button
            className={`tab-nav-btn ${activeTab === 'style' ? 'active' : ''}`}
            onClick={() => setActiveTab('style')}
          >
            Style
          </button>
        </div>

        <div className="tab-content">
          {activeTab === 'content' && (
            <div className="tab-pane active">
              <div className="content-section">
                <h3 className="section-title">Link Behavior</h3>
                <div className="segmented-control">
                  <div className="segmented-option">
                    <input
                      type="radio"
                      id="newTab"
                      name="linkBehavior"
                      checked={settings.openInNewTab === true}
                      onChange={() => setSettings({...settings, openInNewTab: true})}
                    />
                    <label htmlFor="newTab">New Tab</label>
                  </div>
                  <div className="segmented-option">
                    <input
                      type="radio"
                      id="sameTab"
                      name="linkBehavior"
                      checked={settings.openInNewTab === false}
                      onChange={() => setSettings({...settings, openInNewTab: false})}
                    />
                    <label htmlFor="sameTab">Same Tab</label>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
                <button className="add-logo-btn" style={{ flex: 1 }} onClick={() => document.getElementById('fileInput')?.click()}>
                  <span>+ Add Image</span>
                </button>
                <button className="add-logo-btn" style={{ flex: 1 }} onClick={addTextItem}>
                  <span>+ Add Text</span>
                </button>
              </div>
              <input
                type="file"
                id="fileInput"
                accept="image/*"
                multiple
                style={{display: 'none'}}
                onChange={handleFileUpload}
              />

              <div className="content-section">
                <h3 className="section-title">Your Items</h3>
                <div className="logo-grid">
                  {logos.length === 0 ? (
                    <div className="empty-state"><p>No items added yet</p></div>
                  ) : (
                    logos.map(logo => (
                      <div key={logo.id} className="logo-grid-item">
                        {logo.type === 'image' ? (
                          <>
                            <img src={logo.url} alt="Logo" />
                            <button className="remove-logo" onClick={() => removeLogo(logo.id)}>×</button>
                            <input
                              type="url"
                              className="logo-link-input"
                              placeholder="Add link (optional)"
                              value={logo.link || ''}
                              onChange={(e) => updateLogoLink(logo.id, e.target.value)}
                            />
                          </>
                        ) : (
                          <>
                            <div style={{
                              width: '100%',
                              height: '80px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              backgroundColor: '#f5f5f5',
                              borderRadius: '8px',
                              fontSize: logo.fontSize + 'px',
                              fontWeight: logo.fontWeight,
                              color: logo.textColor,
                              padding: '10px'
                            }}>
                              {logo.text}
                            </div>
                            <button className="remove-logo" onClick={() => removeLogo(logo.id)}>×</button>
                            <input
                              type="text"
                              className="logo-link-input"
                              placeholder="Text content"
                              value={logo.text || ''}
                              onChange={(e) => updateTextItem(logo.id, 'text', e.target.value)}
                              style={{ marginBottom: '5px' }}
                            />
                            <div style={{ display: 'flex', gap: '5px', marginBottom: '5px' }}>
                              <input
                                type="color"
                                value={logo.textColor || '#000000'}
                                onChange={(e) => updateTextItem(logo.id, 'textColor', e.target.value)}
                                title="Text Color"
                                style={{ width: '50px', height: '30px', cursor: 'pointer' }}
                              />
                              <input
                                type="number"
                                placeholder="Size"
                                value={logo.fontSize || 24}
                                onChange={(e) => updateTextItem(logo.id, 'fontSize', parseInt(e.target.value))}
                                style={{ width: '60px', padding: '5px' }}
                                min="12"
                                max="72"
                              />
                              <select
                                value={logo.fontWeight || 'bold'}
                                onChange={(e) => updateTextItem(logo.id, 'fontWeight', e.target.value)}
                                style={{ flex: 1, padding: '5px' }}
                              >
                                <option value="normal">Normal</option>
                                <option value="bold">Bold</option>
                                <option value="900">Black</option>
                              </select>
                            </div>
                            <input
                              type="url"
                              className="logo-link-input"
                              placeholder="Add link (optional)"
                              value={logo.link || ''}
                              onChange={(e) => updateLogoLink(logo.id, e.target.value)}
                            />
                          </>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              <button className="templates-btn" onClick={() => setShowTemplates(true)}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Back to Templates
              </button>
              <button className="reset-btn" onClick={resetToDefaults}>Reset to Default</button>
            </div>
          )}

          {activeTab === 'layout' && (
            <div className="tab-pane active">
              <div className="content-section">
                <h3 className="section-title">Animation</h3>
                <div className="control-group">
                  <label htmlFor="speed">
                    <span className="control-label-text">Transition Speed</span>
                    <span className="control-value">{settings.speed}s</span>
                  </label>
                  <input
                    type="range"
                    id="speed"
                    min="5"
                    max="60"
                    value={settings.speed}
                    onChange={(e) => setSettings({...settings, speed: parseInt(e.target.value)})}
                  />
                </div>
              </div>

              <div className="content-section">
                <h3 className="section-title">Logo Size</h3>
                <div className="control-group">
                  <label htmlFor="logoSize">
                    <span className="control-label-text">Desktop Height</span>
                    <span className="control-value">{settings.logoSize}px</span>
                  </label>
                  <input
                    type="range"
                    id="logoSize"
                    min="20"
                    max="200"
                    value={settings.logoSize}
                    onChange={(e) => setSettings({...settings, logoSize: parseInt(e.target.value)})}
                  />
                </div>

                <div className="control-group">
                  <label htmlFor="logoSizeMobile">
                    <span className="control-label-text">Mobile Height</span>
                    <span className="control-value">{settings.logoSizeMobile}px</span>
                  </label>
                  <input
                    type="range"
                    id="logoSizeMobile"
                    min="20"
                    max="150"
                    value={settings.logoSizeMobile}
                    onChange={(e) => setSettings({...settings, logoSizeMobile: parseInt(e.target.value)})}
                  />
                </div>
              </div>

              <div className="content-section">
                <h3 className="section-title">Spacing</h3>
                <div className="control-group">
                  <label htmlFor="spacing">
                    <span className="control-label-text">Desktop Spacing</span>
                    <span className="control-value">{settings.spacing}px</span>
                  </label>
                  <input
                    type="range"
                    id="spacing"
                    min="10"
                    max="200"
                    value={settings.spacing}
                    onChange={(e) => setSettings({...settings, spacing: parseInt(e.target.value)})}
                  />
                </div>

                <div className="control-group">
                  <label htmlFor="spacingMobile">
                    <span className="control-label-text">Mobile Spacing</span>
                    <span className="control-value">{settings.spacingMobile}px</span>
                  </label>
                  <input
                    type="range"
                    id="spacingMobile"
                    min="10"
                    max="150"
                    value={settings.spacingMobile}
                    onChange={(e) => setSettings({...settings, spacingMobile: parseInt(e.target.value)})}
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'style' && (
            <div className="tab-pane active">
              <div className="content-section">
                <h3 className="section-title">Logo Color Scheme</h3>
                <div className="segmented-control">
                  <div className="segmented-option">
                    <input
                      type="radio"
                      id="colorOriginal"
                      name="logoColorScheme"
                      checked={settings.logoColorScheme === 'original'}
                      onChange={() => setSettings({...settings, logoColorScheme: 'original'})}
                    />
                    <label htmlFor="colorOriginal">Original</label>
                  </div>
                  <div className="segmented-option">
                    <input
                      type="radio"
                      id="colorGrayscale"
                      name="logoColorScheme"
                      checked={settings.logoColorScheme === 'grayscale'}
                      onChange={() => setSettings({...settings, logoColorScheme: 'grayscale'})}
                    />
                    <label htmlFor="colorGrayscale">Grayscale</label>
                  </div>
                </div>
              </div>

              <div className="content-section">
                <h3 className="section-title">Background</h3>
                <div className="segmented-control">
                  <div className="segmented-option">
                    <input
                      type="radio"
                      id="bgTypeSolid"
                      name="bgType"
                      checked={settings.bgType === 'solid'}
                      onChange={() => setSettings({...settings, bgType: 'solid'})}
                    />
                    <label htmlFor="bgTypeSolid">Color</label>
                  </div>
                  <div className="segmented-option">
                    <input
                      type="radio"
                      id="bgTypeGradient"
                      name="bgType"
                      checked={settings.bgType === 'gradient'}
                      onChange={() => setSettings({...settings, bgType: 'gradient'})}
                    />
                    <label htmlFor="bgTypeGradient">Gradient</label>
                  </div>
                </div>
              </div>

              {settings.bgType === 'solid' ? (
                <div className="content-section">
                  <div className="control-group">
                    <input
                      type="color"
                      id="bgColor"
                      value={settings.bgColor}
                      onChange={(e) => setSettings({...settings, bgColor: e.target.value})}
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="content-section">
                    <div className="gradient-presets">
                      {gradientPresets.map((preset, index) => (
                        <div
                          key={index}
                          className="gradient-preset"
                          style={{background: `linear-gradient(${preset.angle}deg, ${preset.color1}, ${preset.color2})`}}
                          onClick={() => setSettings({
                            ...settings,
                            gradientColor1: preset.color1,
                            gradientColor2: preset.color2,
                            gradientDirection: preset.angle
                          })}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="content-section">
                    <div className="control-group">
                      <label>
                        <span className="control-label-text">Colors</span>
                        <div className="color-handler-group">
                          <div className="color-handler" style={{backgroundColor: settings.gradientColor1}}>
                            <input
                              type="color"
                              value={settings.gradientColor1}
                              onChange={(e) => setSettings({...settings, gradientColor1: e.target.value})}
                            />
                          </div>
                          <span className="color-divider">—</span>
                          <div className="color-handler" style={{backgroundColor: settings.gradientColor2}}>
                            <input
                              type="color"
                              value={settings.gradientColor2}
                              onChange={(e) => setSettings({...settings, gradientColor2: e.target.value})}
                            />
                          </div>
                        </div>
                      </label>
                    </div>
                  </div>

                  <div className="content-section">
                    <div className="control-group">
                      <label htmlFor="gradientDirection">
                        <span className="control-label-text">Direction</span>
                        <span className="control-value">{settings.gradientDirection}°</span>
                      </label>
                      <input
                        type="range"
                        id="gradientDirection"
                        min="0"
                        max="360"
                        step="15"
                        value={settings.gradientDirection}
                        onChange={(e) => setSettings({...settings, gradientDirection: parseInt(e.target.value)})}
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="content-section">
                <div className="control-group">
                  <label>
                    <span className="control-label-text">Corner Radius</span>
                    <div className="corner-icons">
                      <div className="corner-icon-option">
                        <input
                          type="radio"
                          id="cornerSquare"
                          name="cornerStyle"
                          checked={settings.cornerStyle === '0'}
                          onChange={() => setSettings({...settings, cornerStyle: '0'})}
                        />
                        <label htmlFor="cornerSquare">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M15.833 4.167V17.5h-1.568V5.735H2.5V4.167z"></path>
                          </svg>
                        </label>
                      </div>
                      <div className="corner-icon-option">
                        <input
                          type="radio"
                          id="cornerRounded"
                          name="cornerStyle"
                          checked={settings.cornerStyle === '8'}
                          onChange={() => setSettings({...settings, cornerStyle: '8'})}
                        />
                        <label htmlFor="cornerRounded">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M9.82 4.167a6.013 6.013 0 0 1 6.01 5.839l.003.174v7.32h-1.568v-7.32a4.445 4.445 0 0 0-4.289-4.442l-.156-.003H2.5V4.167h7.32Z"></path>
                          </svg>
                        </label>
                      </div>
                      <div className="corner-icon-option">
                        <input
                          type="radio"
                          id="cornerCircular"
                          name="cornerStyle"
                          checked={settings.cornerStyle === '50'}
                          onChange={() => setSettings({...settings, cornerStyle: '50'})}
                        />
                        <label htmlFor="cornerCircular">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M3.284 4.167c6.856 0 12.428 5.498 12.547 12.326l.002.223v.784h-1.568v-.784c0-5.994-4.803-10.866-10.77-10.979l-.21-.002H2.5V4.167h.784Z"></path>
                          </svg>
                        </label>
                      </div>
                      <div className="corner-icon-option">
                        <input
                          type="radio"
                          id="cornerCustom"
                          name="cornerStyle"
                          checked={settings.cornerStyle === 'custom'}
                          onChange={() => setSettings({...settings, cornerStyle: 'custom'})}
                        />
                        <label htmlFor="cornerCustom">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M3.864 8.333a1.363 1.363 0 1 1 0 2.726 1.363 1.363 0 0 1 0-2.726Zm6.136 0a1.363 1.363 0 1 1 .001 2.726A1.363 1.363 0 0 1 10 8.333Zm6.136 0a1.363 1.363 0 1 1 .001 2.726 1.363 1.363 0 0 1 0-2.726Z"></path>
                          </svg>
                        </label>
                      </div>
                    </div>
                  </label>
                </div>

                {settings.cornerStyle === 'custom' && (
                  <div className="corner-custom-slider active">
                    <div className="control-group">
                      <label htmlFor="cornerRadius">
                        <span className="control-label-text">Custom Radius</span>
                        <span className="control-value">{settings.cornerRadius}px</span>
                      </label>
                      <input
                        type="range"
                        id="cornerRadius"
                        min="0"
                        max="100"
                        value={settings.cornerRadius}
                        onChange={(e) => setSettings({...settings, cornerRadius: parseInt(e.target.value)})}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="main-content">
        <div className="preview-area">
          <div className="ticker-container">
            <div
              className="ticker-wrapper"
              style={{
                background: getBackground(),
                borderRadius: getBorderRadius()
              }}
            >
              <div
                className="ticker-track"
                style={{
                  animationDuration: `${settings.speed}s`
                }}
              >
                {[...logos, ...logos].map((logo, index) => (
                  <div
                    key={index}
                    className="ticker-item"
                    style={{marginRight: `${settings.spacing}px`}}
                  >
                    {logo.type === 'image' ? (
                      logo.link ? (
                        <a
                          href={logo.link}
                          target={settings.openInNewTab ? "_blank" : "_self"}
                          rel={settings.openInNewTab ? "noopener noreferrer" : undefined}
                          style={{ display: 'inline-block', textDecoration: 'none' }}
                        >
                          <img
                            src={logo.url}
                            alt="Logo"
                            style={{
                              height: `${settings.logoSize}px`,
                              filter: settings.logoColorScheme === 'grayscale' ? 'grayscale(100%)' : 'none',
                              cursor: 'pointer'
                            }}
                          />
                        </a>
                      ) : (
                        <img
                          src={logo.url}
                          alt="Logo"
                          style={{
                            height: `${settings.logoSize}px`,
                            filter: settings.logoColorScheme === 'grayscale' ? 'grayscale(100%)' : 'none'
                          }}
                        />
                      )
                    ) : (
                      logo.link ? (
                        <a
                          href={logo.link}
                          target={settings.openInNewTab ? "_blank" : "_self"}
                          rel={settings.openInNewTab ? "noopener noreferrer" : undefined}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            height: `${settings.logoSize}px`,
                            textDecoration: 'none',
                            cursor: 'pointer'
                          }}
                        >
                          <span style={{
                            fontSize: `${logo.fontSize}px`,
                            fontWeight: logo.fontWeight,
                            color: logo.textColor,
                            whiteSpace: 'nowrap'
                          }}>
                            {logo.text}
                          </span>
                        </a>
                      ) : (
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          height: `${settings.logoSize}px`,
                          fontSize: `${logo.fontSize}px`,
                          fontWeight: logo.fontWeight,
                          color: logo.textColor,
                          whiteSpace: 'nowrap'
                        }}>
                          {logo.text}
                        </span>
                      )
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="export-section">
            <h2>Embed Code</h2>
            <p>Copy the code below and paste it into your website where you want the logo ticker to appear. It's completely self-contained and ready to use!</p>
            <div className="code-box">{generateEmbedCode()}</div>
            <button className="copy-btn" onClick={copyEmbedCode}>Copy to Clipboard</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LogoTickerPage;
