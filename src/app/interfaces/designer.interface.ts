/**
 * designer.interface.ts
 * Common types and interfaces used in DesignerComponent and DesignerService
 */

import { fabric } from 'fabric';

/** All panel types available in the sidebar */
export type TPanelType =
    | 'medias'
    | 'shapes'
    | 'texts'
    | 'datasets'
    | `placeholders`
    | 'layers'
    | 'fonts'
    | 'colors'
    | 'positions';

export type TFabricImage = fabric.Image & { type: 'image'; newsReference?: string };

export type TFabricVideo = fabric.Image & { type: 'video'; source?: HTMLVideoElement };

/** Extended Fabric text objects with newsReference property */
export type TFabricTextWithNews = fabric.Text & { newsReference?: string };
export type TFabricTextboxWithNews = fabric.Textbox & { newsReference?: string };

/** Basic shape properties */
export interface IShapeProperties {
    fill: string;
    stroke: string;
    strokeWidth: number;
    borderRadius?: number;
}

/** Text-related properties */
export interface ITextProperties {
    fill?: string;
    color?: string;
    fontFamily: string;
    fontSize?: number;
    lineHeight?: number;
    letterSpacing?: number;
    textAlign?: 'left' | 'center' | 'right' | 'justify' | string;
    textDecoration?: string;
    fontWeight?: number | string;
    fontStyle?: 'normal' | 'italic' | `string` | string;
    shadow?: ITextShadow;
}

export interface ITextShadow {
    color?: string;
    blur?: string;
    offsetX?: string;
    offsetY?: string;
}

/** Media object properties (image, video) */
export interface IMediaProperties {
    borderColor: string;
    borderWidth: number;
}

/** Custom wrapper for fabric object */
export interface ICanvasObject extends fabric.Object {
    name?: string;
    type: string;
    visible?: boolean;
    locked?: boolean;
}

/** Group of datasets shown in tree structure */
export interface IDatasetGroup {
    name: string;
    expanded?: boolean;
    datasets: { name: string; value: string }[];
}

export interface IContextMenuState {
    visible: boolean;
    x: number;
    y: number;
}
