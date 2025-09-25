import { fabric } from 'fabric';

import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Article } from './parser.service';

@Injectable({ providedIn: 'root' })
export class DesignerService {
    constructor(private httpClient: HttpClient) {}

    /**
     * Initiates download of the generated HTML content as a `.html` file.
     *
     * @param workspace - The workspace background object
     * @param canvas - The Fabric.js canvas instance used to generate the export
     * @param article - Optional article data to replace placeholder content
     */
    downloadHtml(workspace: fabric.Object | undefined, canvas: fabric.Canvas, article?: Article | null): void {
        const html = this.exportToHtml(workspace, canvas, article);
        // return;

        const blob = new Blob([html], { type: 'text/html' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = 'design-export.html';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    /**
     * Opens a new browser tab or window and displays the HTML version of the current design.
     *
     * @param workspace - The workspace background object
     * @param canvas - The Fabric.js canvas instance used to generate the preview
     * @param article - Optional article data to replace placeholder content
     */
    previewHtml(workspace: fabric.Object | undefined, canvas: fabric.Canvas, article?: Article | null): void {
        const html = this.exportToHtml(workspace, canvas, article);

        // Create a Blob URL that can be refreshed
        const blob = new Blob([html], { type: 'text/html' });
        const blobUrl = URL.createObjectURL(blob);

        // Open the preview in a new window
        const previewWindow = window.open(blobUrl, '_blank');

        // Clean up the Blob URL when the window is closed
        if (previewWindow) {
            previewWindow.addEventListener('beforeunload', () => {
                URL.revokeObjectURL(blobUrl);
            });
        }
    }

    exportToJson(workspace: fabric.Object | undefined, canvas: fabric.Canvas): any[] {
        const workspaceLeft = workspace?.left || 0;
        const workspaceTop = workspace?.top || 0;

        const fabricObjects = canvas.getObjects().filter((obj) => obj !== workspace);
        const layoutElements: any[] = [];

        if (fabricObjects.length <= 0) {
            alert(`Please add some options!`);
            return [];
        }

        for (const fabricObject of fabricObjects) {
            if (!fabricObject.visible) continue;

            //@ts-ignore
            const id = fabricObject.tempId || 'object';
            //@ts-ignore
            const tempId = fabricObject.tempId || '';
            const left = (fabricObject.left || 0) - workspaceLeft;
            const top = (fabricObject.top || 0) - workspaceTop;
            const width = fabricObject.getScaledWidth() || 0;
            const height = fabricObject.getScaledHeight() || 0;
            const opacity = fabricObject.opacity ?? 1;
            const rotation = fabricObject.angle ?? 0;
            const zIndex = canvas.getObjects().indexOf(fabricObject);

            if (fabricObject.data?.type === 'text-container') {
                layoutElements.push({
                    id,
                    tempId,
                    type: 'text-container',
                    x: left,
                    y: top,
                    width: '100%',
                    containerPadding: fabricObject.data.containerPadding || '0 60px',
                    containerPosition: fabricObject.data.containerPosition || 'bottom',
                    headlineSpacing: fabricObject.data.headlineSpacing || 20,
                    opacity,
                    rotation,
                    zIndex,
                    headline: {
                        content: '{{headline}}',
                        fontSize: fabricObject.data.headline?.fontSize || 60,
                        color: fabricObject.data.headline?.color || '#ffffff',
                        fontWeight: fabricObject.data.headline?.fontWeight || 'bold',
                        fontFamily: fabricObject.data.headline?.fontFamily || 'inherit',
                        lineHeight: fabricObject.data.headline?.lineHeight || 1.2,
                        css: {
                            textShadow: fabricObject.data.headline?.css?.textShadow || '0 2px 4px rgba(0, 0, 0, 0.8)',
                        },
                    },
                    subtitle: {
                        content: '{{subtitle}}',
                        fontSize: fabricObject.data.subtitle?.fontSize || 40,
                        color: fabricObject.data.subtitle?.color || '#ffffff',
                        fontWeight: fabricObject.data.subtitle?.fontWeight || 'normal',
                        fontFamily: fabricObject.data.subtitle?.fontFamily || 'inherit',
                        lineHeight: fabricObject.data.subtitle?.lineHeight || 1.6,
                        css: {
                            textShadow: fabricObject.data.subtitle?.css?.textShadow || '0 2px 4px rgba(0, 0, 0, 0.6)',
                        },
                    },
                    overline: {
                        content: '{{overline}}',
                        fontSize: fabricObject.data.overline?.fontSize || 14,
                        color: fabricObject.data.overline?.color || '#ffffff',
                        fontWeight: fabricObject.data.overline?.fontWeight || 'normal',
                        fontFamily: fabricObject.data.overline?.fontFamily || 'inherit',
                        lineHeight: fabricObject.data.overline?.lineHeight || 1.4,
                        css: {
                            textShadow: fabricObject.data.overline?.css?.textShadow || '0 1px 2px rgba(0, 0, 0, 0.5)',
                        },
                    },
                });
                continue;
            }

            if (fabricObject.data?.type === 'image-container') {
                layoutElements.push({
                    id: 'main-image',
                    tempId,
                    type: 'image',
                    x: left,
                    y: top,
                    width: 'auto',
                    height,
                    src: fabricObject.data.src,
                    alt: 'News article image',
                    isMainImage: true,
                    opacity,
                    rotation,
                    zIndex,
                    borderRadius: 0,
                });
                continue;
            }

            if (fabricObject.type === 'textbox' || fabricObject.type === 'text') {
                const text = fabricObject as fabric.Textbox & { shadow?: fabric.Shadow };
                const shadow = text.shadow as fabric.Shadow;

                layoutElements.push({
                    id,
                    tempId,
                    type: 'text',
                    x: left,
                    y: top,
                    content: text.text || '',
                    fontSize: text.fontSize || 40,
                    fontWeight: text.fontWeight || 'normal',
                    fontStyle: text.fontStyle || 'normal',
                    fontFamily: text.fontFamily || 'Arial',
                    color: text.fill || '#000000',
                    textAlign: text.textAlign || 'left',
                    lineHeight: text.lineHeight || 1.2,
                    letterSpacing: (text as any).letterSpacing || 0,
                    textDecoration: (text as any).textDecoration || 'none',
                    opacity,
                    rotation,
                    zIndex,
                    width,
                    height,
                    paddingX: 40,
                    paddingY: 20,
                    css: {
                        borderRadius: 0,
                        background: text.backgroundColor || 'transparent',
                        textShadow: shadow
                            ? `${shadow.offsetX}px ${shadow.offsetY}px ${shadow.blur}px ${shadow.color}`
                            : '',
                    },
                });
                continue;
            }

            if (fabricObject.type === 'image') {
                const img = fabricObject as fabric.Image;
                const isMainImage = (fabricObject as any).isMainImage;
                layoutElements.push({
                    id,
                    tempId,
                    type: 'image',
                    x: left,
                    y: top,
                    width: isMainImage ? 'auto' : width,
                    height,
                    src: img.getSrc() || '',
                    alt: fabricObject.name || 'image',
                    isMainImage,
                    opacity,
                    rotation,
                    zIndex,
                    borderRadius: (fabricObject as any).rx || 0,
                    strokeWidth: img.strokeWidth || 0,
                    strokeColor: img.stroke || 'transparent',
                    css: {
                        borderRadius: (fabricObject as any).rx || 0,
                        border: img.stroke ? `${img.strokeWidth}px solid ${img.stroke}` : 'none',
                        filter: 'drop-shadow(0 2px 4px rgba(0, 0, 0, 0.5))',
                    },
                });
                continue;
            }

            if (fabricObject.type === 'video') {
                const video = fabricObject as fabric.Image & { source?: HTMLVideoElement };
                layoutElements.push({
                    id,
                    tempId,
                    type: 'video',
                    x: left,
                    y: top,
                    width,
                    height,
                    src: video.source?.currentSrc || '',
                    opacity,
                    rotation,
                    zIndex,
                    borderRadius: (fabricObject as any).rx || 0,
                    strokeWidth: video.strokeWidth || 0,
                    strokeColor: video.stroke || 'transparent',
                    css: {
                        borderRadius: (fabricObject as any).rx || 0,
                        border: video.stroke ? `${video.strokeWidth}px solid ${video.stroke}` : 'none',
                    },
                });
                continue;
            }

            if (fabricObject.type === 'circle') {
                const circle = fabricObject as fabric.Circle;
                layoutElements.push({
                    id,
                    tempId,
                    type: 'shape',
                    x: left,
                    y: top,
                    width,
                    height,
                    shapeType: 'circle',
                    opacity,
                    rotation,
                    zIndex,
                    fill: circle.fill || '#000000',
                    stroke: circle.stroke || 'transparent',
                    strokeWidth: circle.strokeWidth || 0,
                    css: {
                        borderRadius: '50%',
                        background: circle.fill || '#000000',
                        border: circle.stroke ? `${circle.strokeWidth}px solid ${circle.stroke}` : 'none',
                    },
                });
                continue;
            }

            if (fabricObject.type === 'rect') {
                const rect = fabricObject as fabric.Rect;
                const isSlanted = fabricObject.data?.shapeType === 'slantedRectangle';

                layoutElements.push({
                    id,
                    tempId,
                    type: 'shape',
                    x: left,
                    y: top,
                    width,
                    height,
                    shapeType: fabricObject.data?.shapeType || 'rectangle',
                    opacity,
                    rotation,
                    zIndex,
                    borderRadius: rect.rx || 0,
                    fill: rect.fill || '#000000',
                    stroke: rect.stroke || 'transparent',
                    strokeWidth: rect.strokeWidth || 0,
                    css: {
                        borderRadius: rect.rx || 0,
                        background: rect.fill || '#000000',
                        border: rect.stroke ? `${rect.strokeWidth}px solid ${rect.stroke}` : 'none',
                        clipPath: fabricObject.data?.clipPath || (isSlanted ? 'polygon(...)' : undefined),
                        boxShadow:
                            fabricObject.data?.boxShadow || (isSlanted ? '0px 5px 10px rgba(0,0,0,0.4)' : undefined),
                    },
                });
                continue;
            }

            if (fabricObject.type === 'line') {
                const line = fabricObject as fabric.Line;
                layoutElements.push({
                    id,
                    tempId,
                    type: 'shape',
                    x: left,
                    y: top,
                    width,
                    height,
                    shapeType: 'line',
                    opacity,
                    rotation,
                    zIndex,
                    stroke: line.stroke || '#000000',
                    strokeWidth: line.strokeWidth || 2,
                    strokeDashArray: line.strokeDashArray || [],
                    css: {
                        background: 'transparent',
                    },
                });
                continue;
            }

            if (fabricObject.type === 'group') {
                const group = fabricObject as fabric.Group;
                layoutElements.push({
                    id,
                    tempId,
                    type: 'group',
                    x: left,
                    y: top,
                    width,
                    height,
                    opacity,
                    rotation,
                    zIndex,
                    children: group.getObjects().map((child) => ({
                        type: child.type,
                        fill: child.fill,
                        stroke: child.stroke,
                        strokeWidth: child.strokeWidth,
                    })),
                });
                continue;
            }

            if (fabricObject.type === 'triangle') {
                layoutElements.push({
                    id,
                    tempId,
                    type: 'shape',
                    x: left,
                    y: top,
                    width,
                    height,
                    shapeType: 'triangle',
                    opacity,
                    rotation,
                    zIndex,
                    fill: fabricObject.fill || '#000000',
                    stroke: fabricObject.stroke || 'transparent',
                    strokeWidth: fabricObject.strokeWidth || 0,
                    css: {
                        background: fabricObject.fill || '#000000',
                        clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)',
                    },
                });
                continue;
            }
        }

        console.log(`layoutElements`, layoutElements);

        // Store uploaded fonts info for API
        const uploadedFonts = (window as any).__uploadedFonts || [];
        if (uploadedFonts.length > 0) {
            layoutElements.push({
                type: 'fonts',
                fonts: uploadedFonts,
            });
        }

        this.httpClient
            .post<any>('https://dummyjson.com/c/generate', {
                json: layoutElements,
                method: `GET`,
            })
            .subscribe({
                next: (res: any) => {
                    const lastPart = res.url.split('/').pop();
                    const link = `https://n-compasstv.github.io/layout-engine/?rid=4d809fdf-d036-4daf-ae1c-d3ace7581bec&eid=${lastPart}`;
                    console.log(`link`, link);
                    window.open(link, '_blank');
                },
                error: (err: any) => {
                    console.error('Error exporting to API:', err);
                },
            });

        return layoutElements;
    }

    saveDesignerToLocalStorage = (workspace: fabric.Object | undefined, canvas: fabric.Canvas): void => {
        const currentCanvas = JSON.stringify(
            canvas.toJSON([
                'id',
                'name',
                'isMainImage',
                'data',
                'newsReference',
                `containerPadding`,
                `containerPosition`,
                `headlineSpacing`,
                `headline`,
                `subtitle`,
                'objects', // Ensure nested group objects are serialized
                'type',   // Preserve object types for groups
                'lockMovementX',
                'lockMovementY',
                'lockScalingX',
                'lockScalingY',
                'lockRotation',
                'lockSkewingX',
                'lockSkewingY',
                'selectable',
                'editable',
                'splitByGrapheme',
                'cursorWidth',
            ]),
        );

        console.log(`currentCanvas`, canvas._objects);
        window.localStorage.setItem(`designer`, currentCanvas);
    };

    getDesignerFromLocalStorage = (
        workspace: fabric.Object | undefined,
        canvas: fabric.Canvas,
        applyZoom: () => void,
    ): void => {
        const canvasJsonString: string = window.localStorage.getItem(`designer`) || '';

        if (!!canvasJsonString) {
            const savedCanvas: any = JSON.parse(canvasJsonString);

            if (!!canvasJsonString)
                canvas.loadFromJSON(savedCanvas, () => {
                    const clip = canvas.getObjects().find((obj) => obj.name === 'clip');
                    if (clip) {
                        clip.set({
                            name: 'clip',
                            hasControls: false,
                            evented: true,
                            lockMovementX: true,
                            lockMovementY: true,
                            lockScalingX: true,
                            lockScalingY: true,
                            lockRotation: true,
                            shadow: new fabric.Shadow({ color: 'rgba(0,0,0,0.8)', blur: 5 }),
                        });
                    }

                    canvas.getObjects().forEach((obj) => {
                        if (obj.type === 'image' && (obj as any).newsReference === 'image') {
                            const placeholderPath = 'assets/images/image-placeholder.png';

                            fetch(placeholderPath)
                                .then((response) => response.blob())
                                .then((blob) => {
                                    const reader = new FileReader();
                                    reader.onload = () => {
                                        const dataUrl = reader.result as string;
                                        (obj as fabric.Image).setSrc(dataUrl, () => {
                                            canvas.renderAll();
                                        });
                                    };
                                    reader.readAsDataURL(blob);
                                })
                                .catch((error) => {
                                    console.error('Error loading placeholder image:', error);
                                });
                        }
                    });

                    // Restore scaling handlers for text elements
                    this.restoreTextScalingHandlers(canvas);

                    canvas.renderAll();
                    canvas.discardActiveObject();
                    canvas.requestRenderAll();
                });
        }
    };

    clearDesignerToLocalStorage = () => {
        window.localStorage.removeItem(`designer`);
    };

    /**
     * Adds scaling handler to a text element to prevent font scaling
     * @param text - The text element to add the handler to
     * @param canvas - The Fabric.js canvas instance
     */
    addTextScalingHandler = (text: fabric.Textbox, canvas: fabric.Canvas): void => {
        const originalFontSize = text.fontSize;
        text.on('scaling', () => {
            const newWidth = text.width! * text.scaleX!;

            text.set({
                width: newWidth,
                scaleX: 1,
                scaleY: 1,
                fontSize: originalFontSize
            });

            canvas.renderAll();
        });
    };

    /**
     * Restores scaling handlers for text elements after loading from JSON
     * Recursively handles text elements within groups (including nested groups)
     * @param canvas - The Fabric.js canvas instance
     */
    restoreTextScalingHandlers = (canvas: fabric.Canvas): void => {
        canvas.getObjects().forEach((obj) => {
            this.processObjectForTextHandlers(obj, canvas);
        });
    };

    /**
     * Recursively processes an object to restore text scaling handlers
     * Handles nested groups by traversing their children
     * @param obj - The fabric object to process
     * @param canvas - The Fabric.js canvas instance
     */
    private processObjectForTextHandlers = (obj: fabric.Object, canvas: fabric.Canvas): void => {
        if (obj.type === 'textbox') {
            // Apply properties for newsReference text elements
            if ((obj as any).newsReference) {
                (obj as any).editable = false;
                (obj as any).cursorWidth = 0;
                (obj as any).splitByGrapheme = false;
            }

            // Add scaling handler
            this.addTextScalingHandler(obj as fabric.Textbox, canvas);
        } else if (obj.type === 'group') {
            // Recursively process group children (supports nested groups)
            const group = obj as fabric.Group;
            group.getObjects().forEach((child) => {
                this.processObjectForTextHandlers(child, canvas);
            });
        }
    };

    /**
     * Creates an accurate HTML representation of the canvas workspace with proper positioning and scaling
     * @param workspace - The workspace background object (usually named 'clip')
     * @param canvas - The Fabric.js canvas instance to extract elements from
     * @param article - Optional article data to replace placeholder content
     * @returns A complete HTML string with accurate positioning
     */
    exportToHtml(workspace: fabric.Object | undefined, canvas: fabric.Canvas, article?: Article | null): string {
        if (!workspace) {
            console.warn('No workspace found, using default dimensions');
        }

        // Deselect all objects to avoid position calculation issues during preview
        canvas.discardActiveObject();
        canvas.renderAll();

        // Get workspace bounds from the actual workspace object
        let workspaceBounds = {
            left: workspace?.left || 0,
            top: workspace?.top || 0,
            width: 1920,
            height: 1080,
        };

        const objects = canvas.getObjects().filter((obj) => obj !== workspace && obj.visible);

        // Include uploaded fonts in the HTML
        const uploadedFontStyles = (window as any).__uploadedFonts || [];
        const fontFaceRules = uploadedFontStyles
            .map(
                (font: any) => `
        @font-face {
            font-family: '${font.name}';
            src: url('${font.url}') format('${font.format}');
        }`,
            )
            .join('\n');

        const workspaceBackground = workspace?.fill || '#ffffff';

        let html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Design Preview</title>
    <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@300;400;500;700&family=Open+Sans:wght@300;400;600;700&family=Lato:wght@300;400;700&family=Montserrat:wght@300;400;500;600;700&family=Raleway:wght@300;400;500;600;700&family=Playfair+Display:wght@400;700&family=Ubuntu:wght@300;400;500;700&family=Oswald:wght@300;400;500;600;700&family=Cabin:wght@400;500;600;700&family=Quicksand:wght@300;400;500;600;700&family=Source+Sans+Pro:wght@300;400;600;700&family=Merriweather:wght@300;400;700&family=Nunito:wght@300;400;600;700&family=PT+Sans:wght@400;700&family=Work+Sans:wght@300;400;500;600;700&family=Fira+Sans:wght@300;400;500;600;700&family=Rubik:wght@300;400;500;600;700&family=Manrope:wght@300;400;500;600;700&family=Poppins:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    <style>
        ${fontFaceRules}

        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        html, body {
            width: 100%;
            height: 100%;
            overflow: hidden;
            font-family: 'Roboto', sans-serif;
        }

        .preview-wrapper {
            width: 100vw;
            height: 100vh;
            background: #f0f0f0;
        }

        .preview-container {
            position: relative;
            width: 100vw;
            height: 100vh;
            background-color: ${workspaceBackground};
            overflow: hidden;
        }

        .design-element {
            position: absolute;
            transform-origin: center center;
        }

        .text-element {
            display: flex;
            align-items: flex-start;
            word-wrap: break-word;
            overflow-wrap: break-word;
            white-space: normal;
            hyphens: auto;
        }

        .image-element, .video-element {
            object-fit: cover;
        }

        .shape-element {
            box-sizing: border-box;
        }
    </style>
</head>
<body>
    <div class="preview-wrapper">
        <div class="preview-container">`;

        // Process each visible object
        for (const obj of objects) {
            // Calculate position relative to workspace using same logic as getObjectPosition in designer.component.ts
            const workspaceOffsetLeft = workspace?.left ?? 0;
            const workspaceOffsetTop = workspace?.top ?? 0;

            const objLeft = (obj.left ?? 0) - workspaceOffsetLeft;
            const objTop = (obj.top ?? 0) - workspaceOffsetTop;

            // Convert to percentages for scalable positioning
            const leftPercent = (objLeft / workspaceBounds.width) * 100;
            const topPercent = (objTop / workspaceBounds.height) * 100;
            const widthPercent = (obj.getScaledWidth() / workspaceBounds.width) * 100;
            const heightPercent = (obj.getScaledHeight() / workspaceBounds.height) * 100;

            const rotation = obj.angle || 0;
            const opacity = obj.opacity ?? 1;
            const scaleX = obj.scaleX || 1;
            const scaleY = obj.scaleY || 1;
            const flipX = obj.flipX ? -1 : 1;
            const flipY = obj.flipY ? -1 : 1;

            let transform = `rotate(${rotation}deg) scaleX(${flipX}) scaleY(${flipY})`;

            console.log(`top`, obj.top);
            console.log(`left`, obj.left);
            console.log(`originX`, obj.originX);
            console.log(`workspaceOffsetLeft`, workspaceOffsetLeft);
            console.log(`workspaceOffsetTop`, workspaceOffsetTop);
            console.log(`objLeft (relative)`, objLeft);
            console.log(`objTop (relative)`, objTop);
            console.log(`leftPercent`, leftPercent);
            console.log(`topPercent`, topPercent);

            const baseStyle = `
                left: ${leftPercent}%;
                top: ${topPercent}%;
                width: ${widthPercent}%;
                height: ${heightPercent}%;
                transform: ${transform};
                opacity: ${opacity};
            `;

            if (obj.type === 'textbox' || obj.type === 'text') {
                const text = obj as fabric.Textbox;

                // Handle placeholder content replacement
                let displayText = text.text || '';
                if (article && (text as any).newsReference) {
                    const newsRef = (text as any).newsReference;
                    switch (newsRef) {
                        case 'title':
                            displayText = article.title || displayText;
                            break;
                        case 'summary':
                            displayText = article.summary || displayText;
                            break;
                        case 'published_at':
                            displayText = article.published_at || displayText;
                            break;
                        case 'author':
                            displayText = article.author || displayText;
                            break;
                        case 'created_at':
                            displayText = article.created_at || displayText;
                            break;
                    }
                }

                // Text shadow
                const shadow = text.shadow as fabric.Shadow;
                let textShadow = '';
                if (shadow) {
                    textShadow = `text-shadow: ${shadow.offsetX}px ${shadow.offsetY}px ${shadow.blur}px ${shadow.color};`;
                }

                // Text alignment
                let justifyContent = 'flex-start';
                if (text.textAlign === 'center') justifyContent = 'center';
                else if (text.textAlign === 'right') justifyContent = 'flex-end';

                // Scale font size relative to viewport height
                const fontSizeVh = (text.fontSize! / workspaceBounds.height) * 100;

                // Convert letter spacing to viewport width units for responsive scaling
                const letterSpacingVw = ((text as any).letterSpacing || 0) / workspaceBounds.width * 100;

                html += `
            <div class="design-element text-element" style="${baseStyle.replace(`height: ${heightPercent}%;`, '')}
                font-family: '${text.fontFamily}';
                font-size: ${fontSizeVh}vh;
                color: ${text.fill};
                font-weight: ${text.fontWeight};
                font-style: ${text.fontStyle};
                text-align: ${text.textAlign};
                line-height: ${text.lineHeight};
                letter-spacing: ${letterSpacingVw}vw;
                text-decoration: ${(text as any).textDecoration || 'none'};
                background-color: ${text.backgroundColor || 'transparent'};
                justify-content: ${justifyContent};
                ${textShadow}
                padding: 0.5vh;
                word-wrap: break-word;
                overflow-wrap: break-word;
                max-width: ${widthPercent}%;
                white-space: normal;
            ">${displayText.replace(/\n/g, '<br>')}</div>`;
            } else if (obj.type === 'image') {
                const img = obj as fabric.Image;

                // Check if this is an image placeholder
                const isPlaceholder =
                    (img as any).newsReference === 'image' || (img as any).data?.type === 'image-container';

                // Determine image source
                let imageSrc = img.getSrc();

                // If this is a placeholder and we have article data with an image, use the article image
                if (isPlaceholder && article?.image) {
                    imageSrc = article.image;
                } else if (isPlaceholder) {
                    // Fallback to placeholder image if no article image is available
                    imageSrc = 'assets/images/image-placeholder.png';
                }

                // Convert fabric.js pixel border radius back to percentage for HTML
                const imgBorderRadiusPercent = (obj as any).rx ? (((obj as any).rx / Math.min(img.getScaledWidth(), img.getScaledHeight())) * 100) : 0;

                html += `
            <img class="design-element image-element" src="${imageSrc}" style="${baseStyle}
                ${img.stroke ? `border: ${img.strokeWidth}px solid ${img.stroke};` : ''}
                border-radius: ${imgBorderRadiusPercent}%;
                object-fit: ${isPlaceholder ? 'fill' : 'cover'};
            " alt="Image" />`;
            } else if (obj.type === 'video') {
                const video = obj as fabric.Image & { source?: HTMLVideoElement };
                const videoSrc = video.source?.currentSrc || '';

                // Convert fabric.js pixel border radius back to percentage for HTML
                const videoBorderRadiusPercent = (obj as any).rx ? (((obj as any).rx / Math.min(video.getScaledWidth(), video.getScaledHeight())) * 100) : 0;

                html += `
            <video class="design-element video-element" autoplay muted loop playsinline style="${baseStyle}
                ${video.stroke ? `border: ${video.strokeWidth}px solid ${video.stroke};` : ''}
                border-radius: ${videoBorderRadiusPercent}%;
            ">
                <source src="${videoSrc}" type="video/mp4">
            </video>`;
            } else if (obj.type === 'rect') {
                const rect = obj as fabric.Rect;

                // Convert fabric.js pixel border radius back to percentage for HTML
                const borderRadiusPercent = rect.rx ? ((rect.rx / Math.min(rect.width!, rect.height!)) * 100) : 0;

                html += `
            <div class="design-element shape-element" style="${baseStyle}
                background-color: ${rect.fill || 'transparent'};
                ${rect.stroke ? `border: ${rect.strokeWidth}px solid ${rect.stroke};` : ''}
                border-radius: ${borderRadiusPercent}%;
            "></div>`;
            } else if (obj.type === 'circle') {
                const circle = obj as fabric.Circle;

                html += `
            <div class="design-element shape-element" style="${baseStyle}
                background-color: ${circle.fill || 'transparent'};
                ${circle.stroke ? `border: ${circle.strokeWidth}px solid ${circle.stroke};` : ''}
                border-radius: 50%;
            "></div>`;
            } else if (obj.type === 'triangle') {
                const triangle = obj as fabric.Triangle;

                html += `
            <div class="design-element shape-element" style="${baseStyle}
                background-color: ${triangle.fill || 'transparent'};
                ${triangle.stroke ? `border: ${triangle.strokeWidth}px solid ${triangle.stroke};` : ''}
                clip-path: polygon(50% 0%, 0% 100%, 100% 100%);
            "></div>`;
            } else if (obj.type === 'line') {
                const line = obj as fabric.Line;

                // Calculate line properties
                const x1 = line.x1 || 0;
                const y1 = line.y1 || 0;
                const x2 = line.x2 || 100;
                const y2 = line.y2 || 0;

                // Calculate line angle and length
                const lineLength = Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
                const lineAngle = Math.atan2(y2 - y1, x2 - x1) * (180 / Math.PI);

                // Line-specific transform (combine with base rotation)
                const totalRotation = rotation + lineAngle;
                const lineTransform = `rotate(${totalRotation}deg) scaleX(${flipX}) scaleY(${flipY})`;

                const strokeDashArray = line.strokeDashArray;
                const borderStyle = strokeDashArray && strokeDashArray.length > 0 ? 'dashed' : 'solid';

                html += `
            <div class="design-element shape-element" style="${baseStyle.replace(`width: ${widthPercent}%;`, `width: ${(lineLength / workspaceBounds.width) * 100}%;`).replace(`height: ${heightPercent}%;`, 'height: 0;').replace(`transform: ${transform};`, `transform: ${lineTransform};`)}
                border-top: ${line.strokeWidth || 2}px ${borderStyle} ${line.stroke || '#000000'};
            "></div>`;
            } else if (obj.type === 'group') {
                html += this.renderGroupElement(obj as fabric.Group, baseStyle, workspaceBounds);
            }
        }

        html += `
        </div>
    </div>
</body>
</html>`;

        return html;
    }

    /**
     * Recursively renders a group element and its children for HTML preview
     * Supports nested groups by calling itself for group children
     * @param group - The Fabric.js group object to render
     * @param baseStyle - The base CSS style string for the group container
     * @param workspaceBounds - The workspace dimensions for scaling calculations
     * @returns HTML string for the group and all its children
     */
    private renderGroupElement(group: fabric.Group, baseStyle: string, workspaceBounds: { width: number; height: number }): string {
        let html = `<div class="design-element" style="${baseStyle}">`;

        // Render group children with proper relative positioning
        group.getObjects().forEach((child) => {
            // In Fabric.js groups, child positions are relative to group center (0,0)
            // We need to convert from group-relative coordinates to container percentages

            // Convert child position from group coordinates to group container percentages
            // Add group.width/2 and group.height/2 to convert from center-based to top-left based
            const childLeftInGroup = child.left! + group.width! / 2;
            const childTopInGroup = child.top! + group.height! / 2;

            // Convert to percentages within the group container
            const childLeft = (childLeftInGroup / group.width!) * 100;
            const childTop = (childTopInGroup / group.height!) * 100;
            const childWidth = (child.getScaledWidth() / group.width!) * 100;
            const childHeight = (child.getScaledHeight() / group.height!) * 100;

            // Handle child rotation relative to group
            const childRotation = child.angle || 0;
            const childFlipX = child.flipX ? -1 : 1;
            const childFlipY = child.flipY ? -1 : 1;
            const childTransform = `rotate(${childRotation}deg) scaleX(${childFlipX}) scaleY(${childFlipY})`;

            const childBaseStyle = `
                position: absolute;
                left: ${childLeft}%;
                top: ${childTop}%;
                width: ${childWidth}%;
                height: ${childHeight}%;
                transform: ${childTransform};
                transform-origin: center center;
            `;

            // Handle nested groups recursively
            if (child.type === 'group') {
                html += this.renderGroupElement(child as fabric.Group, childBaseStyle, workspaceBounds);
            } else if (child.type === 'rect') {
                const childRect = child as fabric.Rect;
                html += `<div style="${childBaseStyle}
                    background-color: ${childRect.fill || 'transparent'};
                    ${childRect.stroke ? `border: ${childRect.strokeWidth}px solid ${childRect.stroke};` : ''}
                    border-radius: ${childRect.rx || 0}px;"></div>`;
            } else if (child.type === 'circle') {
                const childCircle = child as fabric.Circle;
                html += `<div style="${childBaseStyle}
                    background-color: ${childCircle.fill || 'transparent'};
                    ${childCircle.stroke ? `border: ${childCircle.strokeWidth}px solid ${childCircle.stroke};` : ''}
                    border-radius: 50%;"></div>`;
            } else if (child.type === 'triangle') {
                const childTriangle = child as fabric.Triangle;
                html += `<div style="${childBaseStyle}
                    background-color: ${childTriangle.fill || 'transparent'};
                    ${childTriangle.stroke ? `border: ${childTriangle.strokeWidth}px solid ${childTriangle.stroke};` : ''}
                    clip-path: polygon(50% 0%, 0% 100%, 100% 100%);"></div>`;
            } else if (child.type === 'line') {
                const childLine = child as fabric.Line;
                const childStrokeDashArray = childLine.strokeDashArray;
                const childBorderStyle = childStrokeDashArray && childStrokeDashArray.length > 0 ? 'dashed' : 'solid';

                html += `<div style="${childBaseStyle}
                    height: 0;
                    border-top: ${childLine.strokeWidth || 2}px ${childBorderStyle} ${childLine.stroke || '#000000'};"></div>`;
            } else if (child.type === 'textbox' || child.type === 'text') {
                const childText = child as fabric.Textbox;
                // Scale font size relative to group and viewport
                const childFontSizeVh = (childText.fontSize! / workspaceBounds.height) * 100;
                const childLetterSpacingVw = ((childText as any).letterSpacing || 0) / workspaceBounds.width * 100;

                html += `<div style="${childBaseStyle}
                    font-family: '${childText.fontFamily}';
                    color: ${childText.fill};
                    font-size: ${childFontSizeVh}vh;
                    font-weight: ${childText.fontWeight};
                    font-style: ${childText.fontStyle};
                    text-align: ${childText.textAlign};
                    line-height: ${childText.lineHeight};
                    letter-spacing: ${childLetterSpacingVw}vw;
                    text-decoration: ${(childText as any).textDecoration || 'none'};
                    background-color: ${childText.backgroundColor || 'transparent'};
                    word-wrap: break-word;
                    overflow-wrap: break-word;
                    white-space: normal;
                    display: flex;
                    align-items: flex-start;
                ">${(childText.text || '').replace(/\n/g, '<br>')}</div>`;
            } else if (child.type === 'image') {
                const childImage = child as fabric.Image;
                // Check if this is an image placeholder within the group
                const isChildPlaceholder =
                    (childImage as any).newsReference === 'image' || (childImage as any).data?.type === 'image-container';

                html += `<img style="${childBaseStyle}
                    object-fit: ${isChildPlaceholder ? 'fill' : 'cover'};
                    ${childImage.stroke ? `border: ${childImage.strokeWidth}px solid ${childImage.stroke};` : ''}
                    border-radius: ${(childImage as any).rx || 0}px;
                " src="${childImage.getSrc()}" alt="Image" />`;
            } else if (child.type === 'video') {
                const childVideo = child as fabric.Image & { source?: HTMLVideoElement };
                const videoSrc = childVideo.source?.currentSrc || '';
                html += `<video style="${childBaseStyle}
                    object-fit: cover;
                    ${childVideo.stroke ? `border: ${childVideo.strokeWidth}px solid ${childVideo.stroke};` : ''}
                    border-radius: ${(childVideo as any).rx || 0}px;
                " autoplay muted loop playsinline>
                    <source src="${videoSrc}" type="video/mp4">
                </video>`;
            }
        });

        html += `</div>`;
        return html;
    }
}
