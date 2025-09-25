import { CdkDragDrop, DragDropModule } from '@angular/cdk/drag-drop';
import { CommonModule } from '@angular/common';
import {
    AfterViewInit,
    ChangeDetectorRef,
    Component,
    computed,
    ElementRef,
    HostListener,
    OnInit,
    Renderer2,
    signal,
    ViewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { fabric } from 'fabric';

import { HttpClient, HttpClientModule } from '@angular/common/http';
import { DesignerService } from '@services/desinger.service';
import { Article, ParserService } from '@services/parser.service';
import { debounceTime, Subject } from 'rxjs';
import {
    SAMPLE_DATASETS,
    SAMPLE_FONTS as SAMPLE_FONT_FAMILIES,
    SAMPLE_IMAGES,
    SAMPLE_VIDEOS,
} from '../../constants/designer.constants';
import {
    IContextMenuState,
    IDatasetGroup,
    IMediaProperties,
    IShapeProperties,
    ITextProperties,
    TFabricTextboxWithNews,
    TFabricTextWithNews,
    TFabricVideo,
    TPanelType,
} from '../../interfaces/designer.interface';

@Component({
    selector: 'app-designer',
    standalone: true,
    imports: [CommonModule, FormsModule, FontAwesomeModule, DragDropModule, HttpClientModule],
    templateUrl: './designer.component.html',
    styleUrls: ['./designer.component.scss'],
})
export class DesignerComponent implements OnInit, AfterViewInit {
    @ViewChild('canvasWrapper') canvasWrapper!: ElementRef<HTMLDivElement>;
    @ViewChild('toolbarWrapper') toolbarWrapper!: ElementRef<HTMLDivElement>;
    @ViewChild('designerWrapper') designerWrapper!: ElementRef<HTMLDivElement>;
    @ViewChild('canvasElement') canvasElement!: ElementRef<HTMLCanvasElement>;

    /** Main Fabric.js canvas instance */
    public canvas!: fabric.Canvas;

    /** Width of the toolbar wrapper in pixels */
    public toolbarWrapperWidth: number = 0;

    /** Width of the designer wrapper in pixels */
    public designerWrapperWidth: number = 0;

    /** Calculated canvas wrapper width as a CSS string */
    public canvasWrapperWidth: string = 'calc(100vw - ' + 76 + 'px)';

    /** Whether the designer panel is currently shown */
    public isShowDesignerPanel: boolean = false;

    /** The active panel currently shown in the sidebar */
    public activePanel?: TPanelType;

    /** Text style properties for textbox objects */
    public textProperties: ITextProperties = {
        color: '#000000',
        fontFamily: 'Arial',
        fontSize: 16,
        lineHeight: 1.2,
        letterSpacing: 0,
        textAlign: 'left',
        textDecoration: 'none',
        fontWeight: 'normal',
        fontStyle: 'normal',
    };

    /** Style properties for shape objects */
    public shapeProperties: IShapeProperties = { fill: '#000000', stroke: '#000000', strokeWidth: 0, borderRadius: 0 };

    /** Style properties for image and video objects */
    public mediaProperties: IMediaProperties = { borderColor: '#000000', borderWidth: 0 };

    /** In-memory clipboard for copying/pasting canvas objects */
    public clipboard: fabric.Object[] = [];

    /** Initial canvas width in pixels */
    public canvasWidth: number = 1920;

    /** Initial canvas height in pixels */
    public canvasHeight: number = 1080;

    /** Padding around canvas objects before expanding */
    public canvasPadding: number = 100;

    /** Context menu state for right-click actions */
    public contextMenu: IContextMenuState = { visible: false, x: 0, y: 0 };

    /** Flag indicating if a textbox is currently being edited */
    public editingText: boolean = false;

    /** The content string being edited in a textbox */
    public currentTextContent: string = '';

    /** Reference to the textbox being edited */
    public textEditElement: fabric.Text | null = null;

    /** Stack of canvas states for undo functionality using Angular Signal */
    public undoStack = signal<string[]>([]);

    /** Stack of canvas states for redo functionality using Angular Signal */
    public redoStack = signal<string[]>([]);

    /** Store fetched RSS articles data */
    public rssArticles: Article[] = [];

    /** Currently selected article UUID */
    public articleUuid: string = '';

    /** Maximum number of undo steps retained */
    public maxUndoSteps: number = 50;

    /** Flag to suppress state saving during undo/redo operations */
    public isUndoRedoInProgress: boolean = false;

    /** Current search query in the dataset panel */
    public datasetSearchQuery: string = '';

    /** Filtered dataset groups matching the search query */
    public filteredDataSetGroups: IDatasetGroup[] = [];

    /** Shadow properties applied to canvas objects */
    public shadowProperties = { color: 'rgba(0,0,0,0.5)', blur: 5, offsetX: 0, offsetY: 0 };

    /** Gradient fill properties for supported objects */
    public gradientProperties = { type: 'linear', startColor: '#ffffff', endColor: '#000000', angle: 0 };

    /** Available text alignment options */
    public textAlignmentOptions = ['left', 'center', 'right', 'justify'];

    /** Available text decoration options */
    public textDecorationOptions = ['none', 'underline', 'overline', 'line-through'];

    /** Toggle visibility of the opacity dropdown */
    public showOpacityDropdown = false;

    /** Current image fit mode for the selected image */
    public currentImageFit: string = 'cover';

    /** Toggle visibility of the layers panel */
    public showLayersPanel = false;

    /** All currently drawn canvas objects, in z-order */
    public layers: fabric.Object[] = [];

    /** Available dataset groups for inserting text */
    public dataSetGroups: IDatasetGroup[] = SAMPLE_DATASETS;

    /** X/Y alignment guide markers */
    public alignmentLines: { x: number | null; y: number | null } = { x: null, y: null };

    /** Fabric line objects used for alignment guides */
    private alignmentLineObjects: fabric.Line[] = [];

    /** Currently selected tab in the media panel */
    public activeMediaTab: 'images' | 'videos' = 'images';

    /** Sample image URLs available for inserting */
    public images: string[] = SAMPLE_IMAGES;

    /** Sample video URLs available for inserting */
    public videos: string[] = SAMPLE_VIDEOS;

    /** Available font families for text styling */
    public fontFamilies: string[] = SAMPLE_FONT_FAMILIES;

    /** Tracks properties shared by selected objects */
    public selectedSharedProps: string[] = [];

    public defaultArticleUUid = `7b7cc6bc-90aa-4dbb-a3e0-6725b01e6d1c`;

    public activeElementOpacity: number = 1;

    private sizeChangeSubject = new Subject<{ dimension: 'width' | 'height'; value: number }>();
    private positionChangeSubject = new Subject<{ axis: 'x' | 'y'; value: number }>();
    // Add these properties
    public showFloatingPanel: boolean = false;
    public floatingPanelPosition = { x: 0, y: 0 };
    public rotationValue: number = 0;
    public isObjectVisible: boolean = true;
    public fillColor: string = '#ffffff';
    public showFillPicker: boolean = false;
    public showBorderPicker: boolean = false;

    public currentZoom: number = 1;

    public hoveredLayer: fabric.Object | null = null;
    public showTextColorPicker: boolean = false;

    public uploadedFonts: Array<{
        name: string;
        url: string;
        file: File;
    }> = [];

    // Computed signals for undo/redo button states
    public canUndo = computed(() => this.undoStack().length > 1);
    public canRedo = computed(() => this.redoStack().length > 0);

    constructor(
        private renderer: Renderer2,
        public designerService: DesignerService,
        public httpClient: HttpClient,
        private cdr: ChangeDetectorRef,
        private parserService: ParserService,
    ) {}

    async ngOnInit(): Promise<void> {
        // Fetch RSS articles on component initialization

        // try {
        //     const rssResponse = this.parserService.getRssArticles();
        //     const data = await rssResponse.toPromise();
        //     this.rssArticles = data?.articles || [];
        //     console.log('RSS Articles:', this.rssArticles);
        // } catch (error) {
        //     console.error('Error fetching RSS articles:', error);
        // }

        // Set all groups to collapsed by default
        this.dataSetGroups = SAMPLE_DATASETS.map((group) => ({
            ...group,
            expanded: false, // Set to false by default
        }));

        this.filteredDataSetGroups = [...this.dataSetGroups];
        this.filterDatasets();

        this.sizeChangeSubject.pipe(debounceTime(200)).subscribe(({ dimension, value }) => {
            const activeObjects = this.canvas?.getActiveObjects() || [];
            if (!activeObjects.length) return;

            activeObjects.forEach((obj) => {
                if (obj.type === 'textbox') {
                    if (dimension === 'width') {
                        (obj as fabric.Textbox).set({ width: value });
                    }
                } else if (obj.type === 'rect' || obj.type === 'circle') {
                    if (dimension === 'width') {
                        obj.set({ width: value, scaleX: 1 });
                    } else {
                        obj.set({ height: value, scaleY: 1 });
                    }
                } else if (obj.type === 'image' || obj.type === 'video') {
                    const originalWidth = obj.width || 1;
                    const originalHeight = obj.height || 1;

                    if (dimension === 'width') {
                        obj.scaleX = value / originalWidth;
                    } else {
                        obj.scaleY = value / originalHeight;
                    }
                }

                obj.setCoords();
            });

            this.canvas?.requestRenderAll();
            this.saveState();
        });

        this.positionChangeSubject.pipe(debounceTime(200)).subscribe(({ axis, value }) => {
            const activeObjects = this.canvas?.getActiveObjects() || [];
            const workspace = this.workspace;

            if (!activeObjects.length || !workspace) return;

            const workspaceBounds = workspace.getBoundingRect(true);

            activeObjects.forEach((obj) => {
                const objBounds = obj.getBoundingRect(true);

                if (axis === 'x') {
                    const newLeft = workspaceBounds.left + value;
                    obj.set({ left: newLeft });
                } else {
                    const newTop = workspaceBounds.top + value;
                    obj.set({ top: newTop });
                }

                obj.setCoords();
            });

            this.canvas.requestRenderAll();
            this.saveState();
        });

        // Initialize article UUID from localStorage or default option
        this.initializeArticleUuid();
    }

    private initializeArticleUuid(): void {
        const savedUuid = localStorage.getItem('articleUuid');
        if (savedUuid) {
            this.articleUuid = savedUuid;
        } else {
            this.articleUuid = this.defaultArticleUUid;
        }

        // Fetch articles for the initial UUID
        if (this.articleUuid) {
            this.fetchArticlesByUuid(this.articleUuid);
        }
    }

    ngAfterViewInit(): void {
        this.initCanvas();
        this.saveState();
    }

    @HostListener('document:keydown', ['$event'])
    handleKeyboardEvent(event: KeyboardEvent) {
        // Check if user is typing in an HTML input field
        const activeElement = document.activeElement as HTMLElement;
        if (
            activeElement &&
            (activeElement.tagName === 'INPUT' ||
                activeElement.tagName === 'TEXTAREA' ||
                activeElement.tagName === 'SELECT' ||
                activeElement.contentEditable === 'true')
        ) {
            return; // Don't process shortcuts when typing in form fields
        }

        // Check if we're currently editing text in a Fabric.js textbox
        if (this.isEditingText()) {
            // Let Fabric.js handle text editing events (copy/paste/cut within text)
            return;
        }

        if (event.ctrlKey || event.metaKey) {
            switch (event.key.toLowerCase()) {
                case 'z':
                    if (event.shiftKey) {
                        this.redo();
                    } else {
                        this.undo();
                    }
                    event.preventDefault();
                    break;
                case 'y':
                    this.redo();
                    event.preventDefault();
                    break;
                case 'c':
                    this.copySelected();
                    break;
                case 'v':
                    this.pasteObject();
                    break;
                case 'x':
                    this.cutSelected();
                    event.preventDefault();
                    break;
                case 'd':
                    this.duplicateSelected();
                    event.preventDefault();
                    break;
                case 's':
                    this.designerService.saveDesignerToLocalStorage(this.workspace, this.canvas);
                    event.preventDefault();
                    break;
                case 'p':
                    this.designerService.previewHtml(this.workspace, this.canvas, this.getRandomArticle());
                    event.preventDefault();
                    break;
            }
        }

        // Handle Delete key (only when not editing text)
        if (event.key === 'Delete') {
            this.deleteSelected();
        }
    }

    /**
     * Checks if we're currently in text editing mode.
     */
    private isEditingText(): boolean {
        if (!this.canvas) return false;

        const activeObject = this.canvas.getActiveObject();
        if (!activeObject) return false;

        // Check if the active object is a text object and is in editing mode
        return (
            (activeObject.type === 'textbox' || activeObject.type === 'i-text') &&
            (activeObject as any).isEditing === true
        );
    }

    @HostListener('document:click', ['$event'])
    public onDocumentClick(event: MouseEvent): void {
        const target = event.target as HTMLElement;
        const dropdown = document.querySelector('.opacity-slider-container');
        const toggleButton = document.querySelector('.opacity-toggle-button'); // optional if you have a button

        if (
            this.showOpacityDropdown &&
            dropdown &&
            !dropdown.contains(target) &&
            (!toggleButton || !toggleButton.contains(target))
        ) {
            this.showOpacityDropdown = false;
        }
    }

    /**
     * Gets the main workspace object (usually the background or canvas boundary)
     *
     * @returns The Fabric object with name 'clip', if found
     */
    public get workspace(): fabric.Object | undefined {
        return this.canvas?.getObjects().find((object) => object.name === 'clip');
    }

    /**
     * Initializes the Fabric.js canvas, workspace, and sets up all event listeners and interaction behaviors.
     */
    initCanvas(): void {
        this.canvas = new fabric.Canvas(this.canvasElement.nativeElement, {
            controlsAboveOverlay: true,
            preserveObjectStacking: true,
        });

        this.canvas.backgroundColor = '#2b2d42';

        fabric.Object.prototype.set({
            cornerColor: '#fff',
            cornerStyle: 'circle',
            borderColor: '#3b82f6',
            borderScaleFactor: 1.5,
            transparentCorners: false,
            borderOpacityWhenMoving: 1,
            cornerStrokeColor: '#3b82f6',
            backgroundColor: 'transparent',
        });

        const initialWorkspace = new fabric.Rect({
            width: this.canvasWidth,
            height: this.canvasHeight,
            name: 'clip',
            fill: 'white',
            selectable: false, // Start as non-selectable
            hasControls: false,
            evented: true,
            lockMovementX: true,
            lockMovementY: true,
            lockScalingX: true,
            lockScalingY: true,
            lockRotation: true,
            hoverCursor: 'pointer',
            borderColor: '#3b82f6',
            shadow: new fabric.Shadow({ color: 'rgba(0,0,0,0.8)', blur: 5 }),
        });

        this.renderer.setStyle(this.canvasWrapper.nativeElement, 'width', this.canvasWrapperWidth);

        this.canvas.setWidth(this.canvasWrapper.nativeElement.offsetWidth);
        this.canvas.setHeight(this.canvasWrapper.nativeElement.offsetHeight);

        this.canvas.add(initialWorkspace);
        this.canvas.centerObject(initialWorkspace);
        this.canvas.clipPath = initialWorkspace;

        // Setup event listeners for state changes
        this.canvas.on('object:added', () => this.saveState());
        this.canvas.on('object:modified', () => {
            this.expandCanvasIfNeeded();
            this.saveState();
        });

        this.canvas.on('object:scaled', () => this.saveState());
        this.canvas.on('object:rotated', () => this.saveState());

        this.canvas.on('selection:created', (e: any) => {
            if (e.selected && e.selected.length > 0) {
                const hasWorkspace = e.selected.some((obj: fabric.Object) => obj.name === 'clip');
                const workspace = this.workspace;

                if (!hasWorkspace && workspace) {
                    workspace.set({
                        selectable: false,
                        evented: true,
                    });
                }
            }

            this.filterWorkspaceFromSelection();
            this.onObjectSelected(e);
        });
        this.canvas.on('selection:updated', (e: any) => {
            const activeObject = this.canvas.getActiveObject();
            const workspace = this.workspace;

            if (workspace && activeObject && activeObject.name !== 'clip') {
                workspace.set({
                    selectable: false,
                    evented: true,
                });
            }

            this.filterWorkspaceFromSelection();
            this.onObjectSelected(e);
        });
        this.canvas.on('selection:cleared', () => {
            this.onSelectionCleared();

            const workspace = this.workspace;
            if (workspace) {
                workspace.set({
                    selectable: false,
                    evented: true, // Keep true so it can be double-clicked
                });
            }
        });

        this.canvas.on('mouse:dblclick', (options) => {
            const target = options.target;
            const workspace = this.workspace;

            if (!workspace) return;

            if (target && target.name === 'clip') {
                // Double-clicked on workspace - make it selectable
                workspace.set({
                    selectable: true,
                    evented: true,
                    hasControls: false,
                    lockMovementX: true,
                    lockMovementY: true,
                });
                this.canvas.setActiveObject(workspace);
                this.canvas.requestRenderAll();
            }
        });

        this.canvas.on('mouse:down', (options) => {
            const target = options.target;
            const workspace = this.workspace;

            if (!workspace) return;

            // Single click logic - only handle deselection
            if (target && target.name !== 'clip') {
                // Clicked on another object, make workspace non-selectable
                workspace.set({
                    selectable: false,
                    evented: true, // Keep evented true so it can be double-clicked
                });
            } else if (!target) {
                // Clicked on empty canvas
                const activeObject = this.canvas.getActiveObject();
                if (activeObject && activeObject.name === 'clip') {
                    this.canvas.discardActiveObject();
                    workspace.set({
                        selectable: false,
                        evented: true, // Keep evented true
                    });
                }
            }
            // Don't activate workspace on single click anymore

            this.canvas.requestRenderAll();
        });

        // Responsive canvas zoom with Ctrl + Wheel
        this.canvasWrapper.nativeElement.addEventListener(
            'wheel',
            (event: WheelEvent) => {
                if (event.ctrlKey) {
                    event.preventDefault();
                    if (event.deltaY < 0) {
                        this.zoomIn();
                    } else {
                        this.zoomOut();
                    }
                }
            },
            { passive: false },
        );
        this.designerService.getDesignerFromLocalStorage(this.workspace, this.canvas, this.applyContainerZoom);

        // Initial centering
        window.addEventListener('resize', () => {
            this.applyContainerZoom();
        });

        this.setupAlignmentGuides();

        setTimeout(() => {
            this.applyContainerZoom();
        }, 100);

        this.undoStack.set([]);
        this.redoStack.set([]);
    }

    /**
     * Toggles the visibility of the designer panel and adjusts canvas width accordingly.
     * @param isShow - Boolean flag to show or hide the designer panel
     */
    public handleSetShowDesigner = (isShow: boolean) => {
        this.isShowDesignerPanel = isShow;
        this.handleSetCanvasWidth();
    };

    /**
     * Adjusts the canvas wrapper width based on the visibility and size of UI elements like toolbar and designer panel.
     */
    private handleSetCanvasWidth = () => {
        setTimeout(() => {
            this.toolbarWrapperWidth = this.toolbarWrapper?.nativeElement?.getBoundingClientRect()?.width ?? 0;
            this.designerWrapperWidth = this.designerWrapper?.nativeElement?.getBoundingClientRect()?.width ?? 0;

            if (!this.isShowDesignerPanel) {
                this.canvasWrapperWidth = 'calc(100vw - ' + this.toolbarWrapperWidth + 'px)';
            } else {
                this.canvasWrapperWidth =
                    'calc(100vw - ' + (this.toolbarWrapperWidth + this.designerWrapperWidth) + 'px)';
            }

            this.renderer.setStyle(this.canvasWrapper.nativeElement, 'width', this.canvasWrapperWidth);
            this.applyContainerZoom();
        });
    };

    /**
     * Changes the currently active property panel in the sidebar.
     * @param panel - The panel type to switch to (e.g., fonts, positions)
     */
    public handlePanelChange = (panel: TPanelType) => {
        this.activePanel = panel;
        this.handleSetShowDesigner(true);
    };

    /**
     * Saves the current canvas state to the undo stack.
     */
    public saveState(): void {
        if (this.isUndoRedoInProgress) return;

        const currentState = JSON.stringify(
            this.canvas.toJSON([
                'id',
                'name',
                'isMainImage',
                'data',
                'containerPadding',
                'containerPosition',
                'headlineSpacing',
                'headline',
                'subtitle',
            ]),
        );

        const currentStack = this.undoStack();

        // Prevent pushing duplicate consecutive states
        if (currentStack.length > 0 && currentStack[currentStack.length - 1] === currentState) {
            return;
        }

        let newStack = [...currentStack, currentState];

        // Limit the undo stack size
        if (newStack.length > this.maxUndoSteps) {
            newStack.shift();
        }

        this.undoStack.set(newStack);
        // Clear redo stack when a new state is saved
        this.redoStack.set([]);
    }

    /**
     * Restores the previous canvas state using the undo stack.
     */
    public undo(): void {
        const currentStack = this.undoStack();
        if (currentStack.length < 2) return; // Need at least 2 states (current + previous)

        this.isUndoRedoInProgress = true;

        // Save current state to redo stack
        const updatedUndoStack = [...currentStack];
        const currentState = updatedUndoStack.pop();

        if (currentState) {
            this.redoStack.set([...this.redoStack(), currentState]);
        }

        // Get previous state
        const previousState = updatedUndoStack[updatedUndoStack.length - 1];

        // Update undo stack
        this.undoStack.set(updatedUndoStack);

        // Load previous state
        this.canvas.loadFromJSON(JSON.parse(previousState), () => {
            // Lock the "clip" workspace object again
            const clip = this.canvas.getObjects().find((obj) => obj.name === 'clip');
            if (clip) {
                clip.set({
                    selectable: true,
                    hasControls: false,
                    lockMovementX: true,
                    lockMovementY: true,
                    lockScalingX: true,
                    lockScalingY: true,
                    lockRotation: true,
                    evented: true,
                    shadow: new fabric.Shadow({ color: 'rgba(0,0,0,0.8)', blur: 5 }),
                });
            }

            // Restore scaling handlers for text elements
            this.designerService.restoreTextScalingHandlers(this.canvas);

            this.canvas.renderAll();
            this.canvas.discardActiveObject();
            this.canvas.requestRenderAll();
            this.isUndoRedoInProgress = false;
        });
    }

    /**
     * Re-applies a reverted canvas state using the redo stack.
     */
    public redo(): void {
        const currentRedoStack = this.redoStack();
        if (currentRedoStack.length === 0) return;

        this.isUndoRedoInProgress = true;

        // Get next state from redo stack
        const updatedRedoStack = [...currentRedoStack];
        const nextState = updatedRedoStack.pop();
        if (!nextState) return;

        // Save current state to undo stack
        const currentState = JSON.stringify(
            this.canvas.toJSON([
                'id',
                'name',
                'isMainImage',
                'data',
                `containerPadding`,
                `containerPosition`,
                `headlineSpacing`,
                `headline`,
                `subtitle`,
            ]),
        );

        this.undoStack.set([...this.undoStack(), currentState]);
        this.redoStack.set(updatedRedoStack);

        // Load next state
        this.canvas.loadFromJSON(JSON.parse(nextState), () => {
            const clip = this.canvas.getObjects().find((obj) => obj.name === 'clip');
            if (clip) {
                clip.set({
                    selectable: true,
                    hasControls: false,
                    lockMovementX: true,
                    lockMovementY: true,
                    lockScalingX: true,
                    lockScalingY: true,
                    lockRotation: true,
                    evented: true,
                    shadow: new fabric.Shadow({ color: 'rgba(0,0,0,0.8)', blur: 5 }),
                });
            }

            // Restore scaling handlers for text elements
            this.designerService.restoreTextScalingHandlers(this.canvas);

            this.canvas.renderAll();
            this.canvas.discardActiveObject();
            this.canvas.requestRenderAll();
            this.isUndoRedoInProgress = false;
        });
    }

    /**
     * Dynamically expands the canvas dimensions if objects exceed current bounds.
     */
    private expandCanvasIfNeeded(): void {
        let needsUpdate = false;
        const objects = this.canvas.getObjects();

        objects.forEach((obj: any) => {
            const objRight = obj.left! + obj.getScaledWidth();
            const objBottom = obj.top! + obj.getScaledHeight();

            if (objRight + this.canvasPadding > this.canvasWidth) {
                this.canvasWidth = objRight + this.canvasPadding;
                needsUpdate = true;
            }

            if (objBottom + this.canvasPadding > this.canvasHeight) {
                this.canvasHeight = objBottom + this.canvasPadding;
                needsUpdate = true;
            }
        });
    }

    /**
     * Deletes the currently selected object from the canvas.
     */
    public deleteSelected(): void {
        const activeObjects = this.canvas?.getActiveObjects() || [];
        if (!activeObjects.length) return;

        // Don't delete workspace
        const filteredObjects = activeObjects.filter((obj) => obj.name !== 'clip');

        filteredObjects.forEach((obj) => {
            this.canvas.remove(obj);
        });

        this.canvas.discardActiveObject();
        this.canvas.requestRenderAll();
        this.saveState();
    }

    /**
     * Creates a proper deep clone of a fabric object using the async clone method.
     * This ensures all properties including gradients, patterns, and custom properties
     * are independently copied without shared references.
     */
    private deepCloneObject(obj: fabric.Object): Promise<fabric.Object> {
        return new Promise((resolve) => {
            obj.clone((clone: fabric.Object) => {
                // Deep clone custom properties that might be shared by reference
                if ((obj as any).data) {
                    (clone as any).data = JSON.parse(JSON.stringify((obj as any).data));
                }

                if ((obj as any).newsReference) {
                    (clone as any).newsReference = (obj as any).newsReference;
                }

                if ((obj as any).tempId) {
                    (clone as any).tempId = this.generateShortId(); // Generate new unique ID
                }

                // Ensure the clone has a unique name
                if (obj.name) {
                    clone.name = this.generateShortId();
                }

                resolve(clone);
            });
        });
    }

    /**
     * Copies the currently selected object to the clipboard.
     */
    public async copySelected(): Promise<void> {
        const activeObjects = this.canvas?.getActiveObjects() || [];
        if (!activeObjects.length) return;

        try {
            const clonePromises = activeObjects.map((obj) => this.deepCloneObject(obj));
            this.clipboard = await Promise.all(clonePromises);
        } catch (error) {
            console.error('Error copying objects:', error);
        }
    }
    /**
     * Pastes the copied object from clipboard onto the canvas.
     */
    public async pasteObject(): Promise<void> {
        if (!Array.isArray(this.clipboard) || this.clipboard.length === 0) return;

        // Clear current selection before pasting
        this.canvas.discardActiveObject();

        const pastedObjects: fabric.Object[] = [];

        try {
            const clonePromises = this.clipboard.map(async (originalObj) => {
                const clone = await this.deepCloneObject(originalObj);

                clone.set({
                    left: (clone.left || 0) + 20,
                    top: (clone.top || 0) + 20,
                    name: this.generateShortId(),
                });

                this.canvas.add(clone);
                return clone;
            });

            const resolvedClones = await Promise.all(clonePromises);
            pastedObjects.push(...resolvedClones);

            // Set only the newly pasted objects as active
            if (pastedObjects.length === 1) {
                this.canvas.setActiveObject(pastedObjects[0]);
            } else if (pastedObjects.length > 1) {
                const group = new fabric.ActiveSelection(pastedObjects, { canvas: this.canvas });
                this.canvas.setActiveObject(group);
            }

            this.canvas.requestRenderAll();
            this.saveState();
        } catch (error) {
            console.error('Error pasting objects:', error);
        }
    }

    /**
     * Duplicates the selected object and offsets it for visibility.
     */
    public async duplicateSelected(): Promise<void> {
        const activeObjects = this.canvas?.getActiveObjects() || [];
        if (!activeObjects.length) return;

        // Discard active object first to ensure original is deselected
        this.canvas.discardActiveObject();

        const duplicates: fabric.Object[] = [];

        try {
            // Process all objects asynchronously
            const clonePromises = activeObjects.map(async (obj) => {
                const clone = await this.deepCloneObject(obj);

                // Clean the clone to prevent memory leaks and infinite loops
                clone.set({
                    left: (clone.left || 0) + 20,
                    top: (clone.top || 0) + 20,
                    name: this.generateShortId(),
                    // Ensure clean state
                    selectable: true,
                    evented: true,
                    hasControls: true,
                    hasBorders: true,
                });

                // Remove any attached event listeners from the clone
                if ((clone as any)._objects) {
                    // Clean group objects if any
                    (clone as any)._objects.forEach((subObj: any) => {
                        if (subObj._eventListeners) {
                            subObj._eventListeners = {};
                        }
                    });
                }

                // Clear event listeners on the clone to prevent memory leaks
                if ((clone as any)._eventListeners) {
                    (clone as any)._eventListeners = {};
                }

                this.canvas.add(clone);
                return clone;
            });

            const resolvedClones = await Promise.all(clonePromises);
            duplicates.push(...resolvedClones);

            // Set only the new duplicates as active
            if (duplicates.length === 1) {
                this.canvas.setActiveObject(duplicates[0]);
            } else if (duplicates.length > 1) {
                const selection = new fabric.ActiveSelection(duplicates, { canvas: this.canvas });
                this.canvas.setActiveObject(selection);
            }

            this.canvas.requestRenderAll();
            this.saveState();
        } catch (error) {
            console.error('Error duplicating objects:', error);
        }
    }

    /**
     * Cuts the currently selected object(s) and stores them in the clipboard.
     */
    public async cutSelected(): Promise<void> {
        const activeObjects = this.canvas?.getActiveObjects() || [];
        if (!activeObjects.length) return;

        try {
            // Store clones in clipboard using proper deep cloning
            const clonePromises = activeObjects.map((obj) => this.deepCloneObject(obj));
            this.clipboard = await Promise.all(clonePromises);

            // Remove from canvas
            activeObjects.forEach((obj) => this.canvas.remove(obj));

            this.canvas.discardActiveObject();

            this.canvas.requestRenderAll();
            this.saveState();
        } catch (error) {
            console.error('Error cutting objects:', error);
        }
    }

    private filterWorkspaceFromSelection(): void {
        const activeSelection = this.canvas.getActiveObject();

        if (activeSelection && activeSelection.type === 'activeSelection') {
            const selection = activeSelection as fabric.ActiveSelection;
            const objects = selection.getObjects();

            // Check if workspace is in the selection
            const hasWorkspace = objects.some((obj) => obj.name === 'clip');

            if (hasWorkspace && objects.length > 1) {
                // Filter out workspace
                const filteredObjects = objects.filter((obj) => obj.name !== 'clip');

                // Clear current selection
                this.canvas.discardActiveObject();

                // Create new selection without workspace
                if (filteredObjects.length === 1) {
                    this.canvas.setActiveObject(filteredObjects[0]);
                } else if (filteredObjects.length > 1) {
                    const newSelection = new fabric.ActiveSelection(filteredObjects, { canvas: this.canvas });
                    this.canvas.setActiveObject(newSelection);
                }

                this.canvas.requestRenderAll();
            }
        }
    }

    /**
     * Handles object selection and updates UI panels accordingly.
     * @param e - Selection event from Fabric.js
     */
    private onObjectSelected(e: any): void {
        this.filterWorkspaceFromSelection();

        const selectedObjects = this.canvas.getActiveObjects();
        if (!selectedObjects || selectedObjects.length === 0) {
            this.selectedSharedProps = [];
            return;
        }

        const activeObject = this.canvas.getActiveObject();
        if (activeObject && activeObject.name === 'clip') {
            // Re-enable selection temporarily for color change
            activeObject.set({
                selectable: true,
                evented: true,
            });
            this.fillColor = (activeObject.fill as string) || '#ffffff';
            this.selectedSharedProps = ['fill'];
        } else {
            this.selectedSharedProps = this.getSharedProperties(selectedObjects) || [];
            this.updatePropertiesPanel();
        }

        // Force change detection
        this.cdr.detectChanges();
    }

    /**
     * Clears the current selection and resets related panels.
     */
    private onSelectionCleared(): void {
        this.selectedSharedProps = []; // Reset to empty array

        if (this.activePanel === 'fonts' || this.activePanel === 'positions') {
            this.activePanel = undefined;
            this.handleSetShowDesigner(false);
        }
    }

    /**
     * Updates property panels (text, shape, media) based on selected object type.
     */
    private updatePropertiesPanel(): void {
        // Populate property values from selectedObject if needed for UI binding
        const activeObjects = this.canvas.getActiveObjects();
        if (!activeObjects || activeObjects.length === 0) return;

        const obj = this.canvas.getActiveObject();
        if (!obj) return;

        // Handle text content for single or multiple text selections
        const textObjects = activeObjects.filter((obj) => obj.type === 'textbox' || obj.type === 'text');
        if (textObjects.length > 0) {
            if (textObjects.length === 1) {
                // Single text element - show its content
                const textObj = textObjects[0] as fabric.Text;
                this.currentTextContent = textObj.text || '';
            } else {
                // Multiple text elements - show blank
                this.currentTextContent = '';
            }
        }

        if (obj.type === 'textbox') {
            const tb = obj as fabric.Textbox;
            this.textProperties.color = (tb.fill as string) || '#000000';
            this.textProperties.fontSize = tb.fontSize || 40;
            this.textProperties.fontFamily = tb.fontFamily || 'Arial';
            this.textProperties.lineHeight = tb.lineHeight || 1.4;
            this.textProperties.letterSpacing = ((tb as any).charSpacing || 0) / 50; // Convert from fabric.js charSpacing units
            this.textProperties.fontWeight = tb.fontWeight || 'normal';
            this.textProperties.fontStyle = tb.fontStyle || 'normal';
        }

        if (obj.type === 'rect' || obj.type === 'circle') {
            this.shapeProperties.fill = (obj.fill as string) || '#000000';
            this.shapeProperties.stroke = (obj.stroke as string) || '#000000';
            this.shapeProperties.strokeWidth = obj.strokeWidth || 0;
            if (obj.type === 'rect') {
                const rect = obj as fabric.Rect;
                // Convert pixels back to percentage
                const width = rect.width || 100;
                const height = rect.height || 100;
                const borderRadiusPercent = rect.rx ? (rect.rx / Math.min(width, height)) * 100 : 0;
                this.shapeProperties.borderRadius = Math.round(borderRadiusPercent);
            }
        }

        if (obj.type === 'image' || obj.type === 'video') {
            this.mediaProperties.borderColor = (obj.stroke as string) || '#000000';
            this.mediaProperties.borderWidth = obj.strokeWidth || 0;

            // Update current image fit mode for the UI
            if (obj.type === 'image') {
                this.currentImageFit = (obj as any).imageFitMode || 'cover';
            }
        }
    }

    /**
     * Moves the provided object to the center of the workspace.
     * @param object - Fabric object to be centered
     */
    private setObjectToCenter(object: fabric.Object) {
        const workspace = this.workspace;
        const center = workspace?.getCenterPoint();

        if (!center) return;

        // @ts-ignore
        this.canvas._centerObject(object, center);
    }

    /**
     * Adds a media (image or video) object to the canvas and centers it.
     * @param type - Media type ('media' for image or 'video')
     * @param url - Source URL of the media
     */
    public addMedia({ type, url }: { type: `media` | `video`; url: string }): void {
        try {
            if (type === `media`) {
                fabric.Image.fromURL(url, (img) => {
                    img.set({
                        left: 100,
                        top: 100,
                        scaleX: 0.3,
                        scaleY: 0.3,
                        stroke: this.mediaProperties.borderColor,
                        strokeWidth: this.mediaProperties.borderWidth,
                        selectable: true,
                        type: 'image',
                        name: this.generateShortId(),
                    });

                    this.setObjectToCenter(img);
                    this.canvas.add(img);
                    this.canvas.setActiveObject(img);
                });
            }

            if (type === `video`) {
                const videoEl = document.createElement('video');
                const videoSource = document.createElement('source');

                videoEl.width = 1080;
                videoEl.height = 760;
                videoEl.crossOrigin = 'anonymous';
                videoEl.muted = true;
                videoEl.autoplay = true;
                videoEl.loop = true;
                videoEl.playsInline = true;
                videoEl.appendChild(videoSource);
                videoEl.src = url;
                videoEl.onended = () => videoEl.play();

                videoEl.onloadeddata = () => {
                    const video = new fabric.Image(videoEl, {
                        name: this.generateShortId(),
                        left: 100,
                        top: 100,
                        scaleX: 0.3,
                        scaleY: 0.3,
                        stroke: this.mediaProperties.borderColor,
                        strokeWidth: this.mediaProperties.borderWidth,
                        selectable: true,
                        type: 'video',

                        source: videoEl,
                    } as TFabricVideo);

                    this.setObjectToCenter(video);
                    this.canvas.add(video);
                    this.canvas.setActiveObject(video);

                    videoEl.play();

                    const render = () => {
                        this.canvas.requestRenderAll();
                        requestAnimationFrame(render);
                    };
                    render();
                };

                videoEl.onerror = () => {
                    console.error('Error loading video');
                };
            }
        } catch (error) {}
    }

    /**
     * Adds a predefined shape to the canvas based on the provided shape type.
     * @param shape - Shape type (e.g., 'square', 'rectangle-radius', 'circle')
     */
    public addShape = (shape: string): void => {
        let fabricObject: fabric.Object | undefined;

        switch (shape) {
            case 'square':
                fabricObject = new fabric.Rect({
                    name: this.generateShortId(),
                    left: 100,
                    top: 100,
                    width: 100,
                    height: 100,
                    fill: `#ffffff`,
                    stroke: this.shapeProperties.stroke,
                    strokeWidth: this.shapeProperties.strokeWidth,
                    rx: 0,
                    ry: 0,
                    selectable: true,
                    type: 'rect',
                });
                break;

            case 'rectangle':
                fabricObject = new fabric.Rect({
                    name: this.generateShortId(),
                    left: 100,
                    top: 100,
                    width: 150,
                    height: 100,
                    fill: `#ffffff`,
                    stroke: this.shapeProperties.stroke,
                    strokeWidth: this.shapeProperties.strokeWidth,
                    rx: 0,
                    ry: 0,
                    selectable: true,
                    type: 'rect',
                });
                break;

            case 'circle':
                fabricObject = new fabric.Circle({
                    name: this.generateShortId(),
                    left: 100,
                    top: 100,
                    radius: 50,
                    fill: `#ffffff`,
                    stroke: this.shapeProperties.stroke,
                    strokeWidth: this.shapeProperties.strokeWidth,
                    selectable: true,
                    type: 'circle',
                });
                break;

            case 'line':
                fabricObject = new fabric.Line([50, 100, 200, 100], {
                    name: this.generateShortId(),
                    stroke: this.shapeProperties.stroke,
                    strokeWidth: this.shapeProperties.strokeWidth,
                    selectable: true,
                });
                break;

            case 'dotted-line':
                fabricObject = new fabric.Line([50, 100, 200, 100], {
                    name: this.generateShortId(),
                    stroke: this.shapeProperties.stroke,
                    strokeWidth: this.shapeProperties.strokeWidth,
                    strokeDashArray: [5, 5],
                    selectable: true,
                });
                break;
        }

        if (fabricObject) {
            this.setObjectToCenter(fabricObject);
            this.canvas.add(fabricObject);
            this.canvas.setActiveObject(fabricObject);
            this.saveState();
        }
    };

    /**
     * Adds a textbox to the canvas with the provided content and style.
     * @param content - The initial content of the text
     * @param fontSize - Font size of the text
     * @param isHeading - Whether the text is a heading or not
     */
    public addText({ content, fontSize, isHeading }: { content: string; fontSize: number; isHeading: boolean }): void {
        const objects = this.canvas.getObjects();
        const countTextElements = objects?.filter((p) => p.type == 'textbox').length ?? 0;
        content = content + ` ${countTextElements + 1}`;

        const text = new fabric.Textbox(content, {
            name: `${this.generateShortId()}`,
            left: 100,
            top: 100,
            width: isHeading ? 300 : 200,
            fontSize: fontSize,
            fontFamily: this.textProperties.fontFamily,
            fill: this.textProperties.color,
            lineHeight: this.textProperties.lineHeight,
            selectable: true,
            type: 'textbox',
            fontWeight: isHeading ? 'bold' : 'normal',
            backgroundColor: 'transparent', // Set to transparent
        });

        // Add scaling handler to prevent font scaling on resize
        this.designerService.addTextScalingHandler(text, this.canvas);

        this.setObjectToCenter(text);
        this.canvas.add(text);
        this.canvas.setActiveObject(text);
        this.saveState();
    }

    public addPlaceholder = (placeholder: `image` | `headline` | `subtitle` | `overline`): void => {
        let rect: fabric.Rect | fabric.Circle | undefined;

        if (placeholder === `image`) {
            const imagePath = 'assets/images/image-placeholder.png';
            this.httpClient.get(imagePath, { responseType: 'blob' }).subscribe((blob) => {
                const reader = new FileReader();
                reader.onload = () => {
                    const dataUrl = reader.result as string;

                    fabric.Image.fromURL(dataUrl, (img) => {
                        img.set({
                            left: 100,
                            top: 100,
                            scaleX: 0.3,
                            scaleY: 0.3,
                            stroke: this.mediaProperties.borderColor,
                            strokeWidth: this.mediaProperties.borderWidth,
                            selectable: true,
                            type: 'image',
                            name: 'main-image',
                            objectCaching: false,
                            data: {
                                id: 'image-container',
                                type: 'image-container',
                                isMainImage: true,
                                src: '{{imageUrl}}',
                            },
                        });

                        // Set newsReference property after creation
                        (img as any).newsReference = 'image';

                        this.setObjectToCenter(img);
                        this.canvas.add(img);
                        this.canvas.setActiveObject(img);
                    });
                };

                reader.readAsDataURL(blob);
            });
        } else if (placeholder === `headline`) {
            const text = new fabric.Textbox('Placeholder Heading', {
                name: `${this.generateShortId()}`,
                left: 100,
                top: 100,
                width: 500,
                fontSize: 22,
                fontFamily: this.textProperties.fontFamily,
                fill: this.textProperties.color,
                lineHeight: this.textProperties.lineHeight,
                selectable: true,
                fontWeight: 'bold',
                backgroundColor: 'transparent',
                editable: false,
                splitByGrapheme: false,
                data: {
                    id: 'text-container',
                    type: 'text-container',
                    containerPosition: 'bottom',
                    containerPadding: '0 60px',
                    headlineSpacing: 20,
                    headline: {
                        content: 'Placeholder Heading',
                        fontSize: 22,
                        color: '#ffffff',
                        fontWeight: 'bold',
                        css: {
                            textShadow: '0 2px 4px rgba(0, 0, 0, 0.8), 0 1px 3px rgba(0, 0, 0, 0.6)',
                        },
                    },
                },
            }) as TFabricTextboxWithNews;

            // Set newsReference property after creation
            text.newsReference = 'title';

            // Add scaling handler to prevent font scaling on resize
            this.designerService.addTextScalingHandler(text, this.canvas);

            this.setObjectToCenter(text);
            this.canvas.add(text);
            this.canvas.setActiveObject(text);
        } else if (placeholder === `subtitle`) {
            const text = new fabric.Textbox('Placeholder subtitle', {
                name: `${this.generateShortId()}`,
                left: 100,
                top: 100,
                width: 300,
                fontSize: 16,
                fontFamily: this.textProperties.fontFamily,
                fill: this.textProperties.color,
                lineHeight: this.textProperties.lineHeight,
                selectable: true,
                backgroundColor: 'transparent',
                editable: false,
                splitByGrapheme: false,
                data: {
                    id: 'text-container',
                    type: 'text-container',
                    containerPosition: 'bottom',
                    containerPadding: '0 60px',
                    headlineSpacing: 20,
                    subtitle: {
                        content: 'Placeholder subtitle',
                        fontSize: 16,
                        color: '#ffffff',
                        lineHeight: 1.6,
                        css: {
                            textShadow: '0 2px 4px rgba(0, 0, 0, 0.6), 0 1px 3px rgba(0, 0, 0, 0.4)',
                        },
                    },
                },
            }) as TFabricTextboxWithNews;

            // Set newsReference property after creation
            text.newsReference = 'summary';

            // Add scaling handler to prevent font scaling on resize
            this.designerService.addTextScalingHandler(text, this.canvas);

            this.setObjectToCenter(text);
            this.canvas.add(text);
            this.canvas.setActiveObject(text);
        } else if (placeholder === `overline`) {
            const text = new fabric.Textbox('Placeholder Overline', {
                name: `${this.generateShortId()}`,
                left: 100,
                top: 100,
                width: 400,
                fontSize: 14,
                fontFamily: this.textProperties.fontFamily,
                fill: this.textProperties.color,
                lineHeight: 1.4,
                selectable: true,
                fontWeight: 'normal',
                backgroundColor: 'transparent',
                editable: false,
                splitByGrapheme: false,
                data: {
                    id: 'text-container',
                    type: 'text-container',
                    containerPosition: 'top',
                    containerPadding: '0 60px',
                    headlineSpacing: 10,
                    overline: {
                        content: 'Placeholder Overline',
                        fontSize: 14,
                        color: '#ffffff',
                        fontWeight: 'normal',
                        lineHeight: 1.4,
                        css: {
                            textShadow: '0 1px 2px rgba(0, 0, 0, 0.5)',
                        },
                    },
                },
            }) as TFabricTextboxWithNews;

            // Set newsReference property after creation
            text.newsReference = 'overline';

            // Add scaling handler to prevent font scaling on resize
            this.designerService.addTextScalingHandler(text, this.canvas);

            this.setObjectToCenter(text);
            this.canvas.add(text);
            this.canvas.setActiveObject(text);
        }
    };

    /**
     * Updates the currently selected object with modified text, shape, or media properties.
     */
    public updateSelectedObject(config?: { isUpdateFontSize?: boolean }): void {
        const targets: any = this.canvas.getActiveObjects();
        if (!targets.length) return;

        let hasChanges = false;

        targets.forEach((obj: any) => {
            try {
                // Special handling for workspace
                if (obj.name === 'clip') {
                    // Only allow fill color change for workspace
                    if (obj.fill !== this.fillColor) {
                        obj.set({ fill: this.fillColor });
                        hasChanges = true;
                    }
                } else if (obj.type === 'textbox') {
                    const updates: any = {};

                    if (obj.fill !== this.textProperties.color) updates.fill = this.textProperties.color;
                    if (obj.fontFamily !== this.textProperties.fontFamily)
                        updates.fontFamily = this.textProperties.fontFamily;
                    if (config?.isUpdateFontSize === true && obj.fontSize !== this.textProperties.fontSize) {
                        updates.fontSize = this.textProperties.fontSize;
                    }
                    if (obj.lineHeight !== this.textProperties.lineHeight)
                        updates.lineHeight = this.textProperties.lineHeight;

                    const newCharSpacing = (this.textProperties.letterSpacing || 0) * 50;
                    if (obj.charSpacing !== newCharSpacing) updates.charSpacing = newCharSpacing;

                    if (obj.fontWeight !== this.textProperties.fontWeight)
                        updates.fontWeight = this.textProperties.fontWeight;
                    if (obj.fontStyle !== this.textProperties.fontStyle)
                        updates.fontStyle = this.textProperties.fontStyle;

                    if (Object.keys(updates).length > 0) {
                        obj.set(updates);
                        hasChanges = true;
                    }
                } else if (obj.type === 'rect' || obj.type === 'circle') {
                    const updates: any = {};

                    if (obj.fill !== this.shapeProperties.fill) updates.fill = this.shapeProperties.fill;
                    if (obj.stroke !== this.shapeProperties.stroke) updates.stroke = this.shapeProperties.stroke;
                    if (obj.strokeWidth !== this.shapeProperties.strokeWidth)
                        updates.strokeWidth = this.shapeProperties.strokeWidth;

                    if (obj.type === 'rect') {
                        // Convert percentage to pixels for fabric.js
                        const width = obj.width || 100;
                        const height = obj.height || 100;
                        const borderRadiusPixels =
                            ((this.shapeProperties.borderRadius || 0) / 100) * Math.min(width, height);
                        if (obj.rx !== borderRadiusPixels) {
                            updates.rx = borderRadiusPixels;
                            updates.ry = borderRadiusPixels;
                        }
                    }

                    if (Object.keys(updates).length > 0) {
                        obj.set(updates);
                        hasChanges = true;
                    }
                } else if (obj.type === 'image' || obj.type === 'video') {
                    const updates: any = {};

                    if (obj.stroke !== this.mediaProperties.borderColor)
                        updates.stroke = this.mediaProperties.borderColor;
                    if (obj.strokeWidth !== this.mediaProperties.borderWidth)
                        updates.strokeWidth = this.mediaProperties.borderWidth;

                    if (Object.keys(updates).length > 0) {
                        obj.set(updates);
                        hasChanges = true;
                    }
                } else if (obj.type === 'line') {
                    const updates: any = {};

                    if (obj.stroke !== this.shapeProperties.stroke) updates.stroke = this.shapeProperties.stroke;
                    if (obj.strokeWidth !== this.shapeProperties.strokeWidth)
                        updates.strokeWidth = this.shapeProperties.strokeWidth;

                    if (Object.keys(updates).length > 0) {
                        obj.set(updates);
                        hasChanges = true;
                    }
                }
            } catch (error) {
                console.error('Error updating object:', error);
            }
        });

        // Only render and save if there were actual changes
        if (hasChanges) {
            this.canvas.renderAll();
            this.saveState();
        }
    }

    /**
     * Updates the text content of selected textbox objects.
     */
    public updateTextContent(): void {
        const activeObjects = this.canvas.getActiveObjects();
        if (!activeObjects || activeObjects.length === 0) return;

        // Filter to only text elements
        const textObjects = activeObjects.filter((obj) => obj.type === 'textbox' || obj.type === 'text');
        if (textObjects.length === 0) return;

        // Update all selected text objects with the new content
        textObjects.forEach((obj) => {
            const textObj = obj as fabric.Text;
            textObj.set('text', this.currentTextContent);

            // Auto-resize width if needed (simplified approach)
            if ((textObj as any).width && textObj.text) {
                // Let Fabric.js handle text sizing automatically
                (textObj as any).set('width', null);
                textObj.setCoords();
            }
        });

        this.canvas.renderAll();
        this.saveState();
    }

    /**
     * Checks if any text elements are currently selected (excluding placeholders).
     */
    public hasTextElementsSelected(): boolean {
        const activeObjects = this.canvas.getActiveObjects();
        if (!activeObjects || activeObjects.length === 0) return false;

        // Check if any selected objects are text elements and not placeholders
        return activeObjects.some(
            (obj) => (obj.type === 'textbox' || obj.type === 'text') && !(obj as any).newsReference,
        );
    }

    /**
     * Applies width or height changes to all selected objects,
     * with type-aware logic and proper scaling.
     */
    public handleSizeChange(event: Event, dimension: 'width' | 'height'): void {
        const input = event.target as HTMLInputElement;
        const value = parseFloat(input.value);

        if (!isNaN(value) && value > 0) {
            this.sizeChangeSubject.next({ dimension, value });
        }
    }

    /**
     * Returns the common position (`left` or `top`) of all selected objects.
     * If all selected objects share the same position along the given axis,
     * it returns that numeric value (rounded to 1 decimal place).
     * Otherwise, it returns a dash (`'-'`) to indicate mixed values.
     *
     * @param axis - `'x'` for horizontal (left), `'y'` for vertical (top)
     * @returns The shared position value or `'-'` if values differ
     */
    public getObjectPosition(axis: 'x' | 'y'): number | string {
        const activeObjects = this.canvas?.getActiveObjects() || [];
        const workspace = this.workspace;

        if (!activeObjects.length || !workspace) return '';

        const offset = axis === 'x' ? (workspace.left ?? 0) : (workspace.top ?? 0);

        const values = activeObjects.map((obj) => {
            const pos = axis === 'x' ? (obj.left ?? 0) : (obj.top ?? 0);
            return pos - offset;
        });

        const allSame = values.every((v) => v === values[0]);

        return allSame ? Math.round(values[0] * 10) / 10 : '-';
    }

    /**
     * Updates the position (X or Y) of the selected object based on user input.
     * @param event - DOM input event
     * @param axis - 'x' or 'y'
     */
    public handlePositionChange(event: Event, axis: 'x' | 'y'): void {
        const input = event.target as HTMLInputElement;
        const value = parseFloat(input.value);

        if (!isNaN(value)) {
            this.positionChangeSubject.next({ axis, value });
        }
    }

    /**
     * Increases the canvas zoom level, up to a maximum limit.
     */
    public zoomIn(): void {
        let zoomRatio = this.canvas.getZoom();
        zoomRatio += 0.05;
        const center = this.canvas.getCenter();
        const newZoom = Math.min(zoomRatio, 2.5);

        // Check if we're already at maximum zoom
        if (zoomRatio >= 2.5) {
            return;
        }

        this.canvas.zoomToPoint(new fabric.Point(center.left, center.top), newZoom);
        this.currentZoom = newZoom;
        this.canvas.requestRenderAll();
    }

    /**
     * Decreases the canvas zoom level, down to a minimum limit.
     */
    public zoomOut(): void {
        let zoomRatio = this.canvas.getZoom();
        zoomRatio -= 0.05;
        const center = this.canvas.getCenter();
        const newZoom = Math.max(zoomRatio, 0.2);

        // Check if we're already at minimum zoom to prevent glitch
        if (zoomRatio <= 0.2) {
            return;
        }

        this.canvas.zoomToPoint(new fabric.Point(center.left, center.top), newZoom);
        this.currentZoom = newZoom;
        this.canvas.requestRenderAll();
    }

    /**
     * Applies responsive zoom to fit the canvas within its wrapper container.
     */
    private applyContainerZoom = (): void => {
        if (this.canvasWrapper && this.canvasWrapper.nativeElement) {
            const container = this.canvasWrapper.nativeElement;
            const canvas = this.canvas;

            const width = container.offsetWidth;
            const height = container.offsetHeight;

            canvas?.setWidth(width);
            canvas?.setHeight(height);

            const center = canvas.getCenter();
            const zoomRatio = 0.85;
            const localWorkspace = canvas.getObjects().find((object) => object.name === 'clip');

            // @ts-ignore
            const scale = fabric.util.findScaleToFit(
                { width: localWorkspace?.width, height: localWorkspace?.height },
                { width: width, height: height },
            );

            const zoom = zoomRatio * scale;

            canvas.setViewportTransform(fabric.iMatrix.concat());
            canvas.zoomToPoint(new fabric.Point(center.left, center.top), zoom);

            // Sync currentZoom with canvas zoom
            this.currentZoom = canvas.getZoom();

            if (!localWorkspace) return;

            const workspaceCenter = localWorkspace.getCenterPoint();
            const viewportTransform = canvas.viewportTransform;

            if (canvas.width === undefined || canvas.height === undefined || !viewportTransform) {
                return;
            }

            viewportTransform[4] = canvas.width / 2 - workspaceCenter.x * viewportTransform[0];

            viewportTransform[5] = canvas.height / 2 - workspaceCenter.y * viewportTransform[3];

            canvas.setViewportTransform(viewportTransform);

            localWorkspace.clone((cloned: fabric.Rect) => {
                canvas.clipPath = cloned;
                canvas.requestRenderAll();
            });
        }
    };

    /**
     * Returns a user-friendly name for a given Fabric object type.
     * @param type - The internal type string (e.g., 'rect', 'textbox')
     * @returns A readable name
     */
    public getObjectTypeName(type: string): string {
        switch (type) {
            case 'textbox':
                return 'Text';
            case 'rect':
                return 'Shape';
            case 'circle':
                return 'Shape';
            case 'image':
                return 'Image';
            case 'video':
                return 'Video';
            default:
                return type;
        }
    }

    /**
     * Sends the selected object one layer backward.
     */
    public moveObjectBackward(): void {
        const activeObject = this.canvas.getActiveObject();
        if (!activeObject) return;
        this.canvas.sendBackwards(activeObject);
        this.canvas.renderAll();
        this.ensureWorkspaceAtBottom();

        this.saveState();
    }

    /**
     * Brings the selected object one layer forward.
     */
    public moveObjectForward(): void {
        const activeObject = this.canvas.getActiveObject();
        if (!activeObject) return;
        this.canvas.bringForward(activeObject);
        this.canvas.renderAll();
        this.ensureWorkspaceAtBottom();

        this.saveState();
    }

    /**
     * Sends the selected object to the back of all objects.
     */
    public moveObjectToBack(): void {
        const activeObject = this.canvas.getActiveObject();
        if (!activeObject) return;
        this.canvas.sendToBack(activeObject);
        this.canvas.renderAll();
        this.ensureWorkspaceAtBottom();
        this.saveState();
    }

    /**
     * Brings the selected object to the front of all objects.
     */
    public moveObjectToFront(): void {
        const activeObject = this.canvas.getActiveObject();
        if (!activeObject) return;
        this.canvas.bringToFront(activeObject);
        this.canvas.renderAll();
        this.ensureWorkspaceAtBottom();

        this.saveState();
    }

    /**
     * Ensures the workspace background object is always rendered at the bottom.
     */
    private ensureWorkspaceAtBottom(): void {
        const workspace = this.canvas.getObjects().find((obj) => obj.name === 'clip');
        if (workspace) {
            this.canvas.sendToBack(workspace);

            this.updateLayersList();
        }
    }

    /**
     * Applies shadow styling to the selected object using current shadow settings.
     */
    public updateShadow(): void {
        const activeObject = this.canvas.getActiveObject();
        if (!activeObject) return;

        activeObject.set({
            shadow: new fabric.Shadow({
                color: this.shadowProperties.color,
                blur: this.shadowProperties.blur,
                offsetX: this.shadowProperties.offsetX,
                offsetY: this.shadowProperties.offsetY,
            }),
        });
        this.canvas.renderAll();
        this.saveState();
    }

    /**
     * Applies gradient fill to the selected object using current gradient settings.
     */
    public updateGradient(): void {
        const activeObject = this.canvas.getActiveObject();
        if (!activeObject) return;

        const gradient = new fabric.Gradient({
            type: this.gradientProperties.type as 'linear' | 'radial',
            coords: {
                x1: 0,
                y1: 0,
                x2: Math.cos((this.gradientProperties.angle * Math.PI) / 180),
                y2: Math.sin((this.gradientProperties.angle * Math.PI) / 180),
                r1: 0,
                r2: 100,
            },
            colorStops: [
                { offset: 0, color: this.gradientProperties.startColor },
                { offset: 1, color: this.gradientProperties.endColor },
            ],
        });

        activeObject.set('fill', gradient);
        this.canvas.renderAll();
        this.saveState();
    }

    /**
     * Cycles through and applies the next available text alignment option
     * for all selected textboxes individually.
     */
    public toggleTextAlignment(): void {
        const selectedObjects = this.canvas.getActiveObjects();

        if (!selectedObjects.length) return;

        selectedObjects.forEach((obj) => {
            if (obj.type !== 'textbox') return;

            const textbox = obj as fabric.Textbox;
            const current = textbox.textAlign;
            let next: 'left' | 'center' | 'right' | 'justify' = 'left';

            if (current === 'left') {
                next = 'center';
            } else if (current === 'center') {
                next = 'right';
            } else if (current === 'right') {
                next = 'justify';
            } else if (current === 'justify') {
                next = 'left';
            }

            textbox.set('textAlign', next);
        });

        this.canvas.requestRenderAll();
        this.saveState();
    }

    /**
     * Gets the alignment of the currently selected text object.
     */
    public get activeTextboxAlignment(): 'left' | 'center' | 'right' | 'justify' | undefined {
        const activeObject = this.canvas.getActiveObject();
        if (!activeObject || activeObject.type !== 'textbox') return;
        const textBox = activeObject as fabric.Textbox;
        return textBox.textAlign as any;
    }

    public updateActiveOpacity(): void {
        const activeObjects = this.canvas.getActiveObjects();

        activeObjects.forEach((obj) => {
            obj.set({ opacity: this.activeElementOpacity });
        });

        this.canvas.requestRenderAll();
        this.saveState();
    }

    /**
     * Toggles the given text decoration (underline, linethrough, overline) for all characters
     * in each selected textbox.
     * @param decor - The text decoration type
     */
    public toggleDecoration(decor: 'underline' | 'linethrough' | 'overline'): void {
        const selectedObjects = this.canvas.getActiveObjects();

        if (!selectedObjects.length) return;

        selectedObjects.forEach((obj) => {
            if (obj.type !== 'textbox') return;

            const textbox = obj as fabric.Textbox;
            const styles = textbox.styles[0];
            let isAllSet = true;

            for (let key in styles) {
                if (styles.hasOwnProperty(key)) {
                    if (!styles[key][decor]) {
                        isAllSet = false;
                        break;
                    }
                }
            }

            const textLines = textbox._textLines;

            for (let line = 0; line < textLines.length; line++) {
                textbox.styles[line] = textbox.styles[line] ?? {};
                for (let char = 0; char < textLines[line].length; char++) {
                    textbox.styles[line][char] = {
                        ...textbox.styles[line][char],
                        [decor]: !isAllSet,
                    };
                }
            }
        });

        this.canvas.requestRenderAll();
        this.saveState();
    }

    /**
     * Toggles bold styling for all selected text objects individually.
     */
    public toggleBold(): void {
        const selectedObjects = this.canvas.getActiveObjects();

        if (!selectedObjects.length) return;

        selectedObjects.forEach((obj) => {
            if (obj.type === 'textbox') {
                const textbox = obj as fabric.Textbox;
                const currentWeight = textbox.fontWeight;
                textbox.set('fontWeight', currentWeight === 'bold' ? 'normal' : 'bold');
            }
        });

        this.canvas.requestRenderAll();
        this.saveState();
    }

    /**
     * Toggles italic styling for all selected text objects individually.
     */
    public toggleItalic(): void {
        const selectedObjects = this.canvas.getActiveObjects();

        if (!selectedObjects.length) return;

        selectedObjects.forEach((obj) => {
            if (obj.type === 'textbox') {
                const textbox = obj as fabric.Textbox;
                const currentStyle = textbox.fontStyle;
                textbox.set('fontStyle', currentStyle === 'italic' ? 'normal' : 'italic');
            }
        });

        this.canvas.requestRenderAll();
        this.saveState();
    }

    /**
     * Toggles the visibility of the opacity dropdown control.
     */
    public toggleOpacityDropdown(): void {
        this.showOpacityDropdown = !this.showOpacityDropdown;
    }

    /**
     * Generates a short readable layer name from a Fabric object.
     * @param layer - Fabric object representing a layer
     * @returns A readable name
     */
    public getLayerName(layer: fabric.Object): string {
        if (!layer?.type) return `Layer`;

        if (layer.type === 'textbox') {
            return (layer as fabric.Textbox).text?.substring(0, 20) || 'Text';
        }

        //@ts-ignore
        return (layer?.type + '-' + (layer?.id || layer?.name || 'Layer')).toUpperCase();
    }

    /**
     * Updates the list of layers shown in the UI.
     */
    public updateLayersList(): void {
        this.layers = this.canvas.getObjects(); // Exclude workspace
        this.layers.reverse(); // Show from top to bottom
    }

    /**
     * Reorders canvas layers when a layer is dragged and dropped in the UI.
     * @param event - Drag-drop event from Angular CDK
     */
    public moveLayer(event: CdkDragDrop<fabric.Object[]>): void {
        const currentIndex = event.currentIndex;
        const prevIndex = event.previousIndex;

        // Calculate new z-index in fabric.js (opposite of array index)
        const newZIndex = this.layers.length - currentIndex - 1;
        const movedObject = this.layers[prevIndex];

        // Move object in fabric.js
        movedObject.moveTo(newZIndex);
        this.canvas.renderAll();
        this.saveState();

        // Update layers list
        this.updateLayersList();
    }

    /**
     * Toggles the visibility of a given layer object.
     * @param layer - Fabric object to toggle
     */
    public toggleLayerVisibility(layer: fabric.Object): void {
        layer.set('visible', !layer.visible);
        this.canvas.renderAll();
        this.saveState();
    }

    /**
     * Locks or unlocks movement, scaling, rotation, and skewing of a layer object.
     * @param layer - Fabric object to lock/unlock
     */
    public toggleLayerLock(layer: fabric.Object): void {
        const isLocked = layer.lockMovementX || false;

        // Toggle all lock properties
        layer.set({
            lockMovementX: !isLocked,
            lockMovementY: !isLocked,
            lockScalingX: !isLocked,
            lockScalingY: !isLocked,
            lockRotation: !isLocked,
            lockSkewingX: !isLocked,
            lockSkewingY: !isLocked,
            selectable: isLocked, // If was locked (true), make selectable (true). If wasn't locked (false), make non-selectable (false)
            evented: isLocked, // If was locked (true), make evented (true). If wasn't locked (false), make non-evented (false)
            hasControls: isLocked, // Show controls only when unlocked
        });

        // If we're unlocking and this is the active object, update controls
        if (isLocked && this.canvas.getActiveObject() === layer) {
            this.canvas.setActiveObject(layer);
        }

        this.canvas.renderAll();
        this.saveState();
    }

    /**
     * Checks if a given object is currently locked.
     * @param object - Fabric object to check
     * @returns True if locked, otherwise false
     */
    public isLockedObject = (object: fabric.Object): boolean => {
        return object?.lockMovementX || false;
    };

    /**
     * Selects and activates the given layer object on the canvas.
     * @param layer - Fabric object to activate
     */
    public selectLayer(layer: fabric.Object): void {
        this.canvas.setActiveObject(layer);
        this.canvas.requestRenderAll();
    }

    /**
     * Generates a short unique alphanumeric string (4 characters).
     */
    private generateShortId(): string {
        // Generate a 4-character alphanumeric ID
        return Math.random().toString(36).substring(2, 6).toUpperCase();
    }

    /**
     * Toggles the expanded state of a dataset group when not in search mode.
     * @param group - The dataset group to toggle
     */
    public toggleDatasetGroup(group: any, event?: MouseEvent): void {
        const originalGroup = this.dataSetGroups.find((g) => g.name === group.name);
        if (originalGroup) {
            originalGroup.expanded = !originalGroup.expanded;
        }

        group.expanded = !group.expanded;
    }

    /**
     * Adds a dataset's text value as a Fabric Textbox to the canvas.
     * @param dataset - The dataset object containing the value to render
     */
    public addDatasetText(dataset: any): void {
        // First create a temporary text object to measure the width
        const tempText = new fabric.Text(dataset.value, { fontSize: 16, fontFamily: this.textProperties.fontFamily });

        // Calculate width with some padding (20px)
        //@ts-ignore
        const calculatedWidth = tempText.calcTextWidth() + 20;

        const text = new fabric.Textbox(dataset.value, {
            name: `${this.generateShortId()}`,
            left: 100,
            top: 100,
            width: calculatedWidth,
            fontSize: 16,
            fontFamily: this.textProperties.fontFamily,
            fill: this.textProperties.color,
            lineHeight: this.textProperties.lineHeight,
            selectable: true,
            type: 'textbox',
            fontWeight: 'normal',
            backgroundColor: 'transparent',
            padding: 5, // Add padding for better appearance
        });

        this.setObjectToCenter(text);
        this.canvas.add(text);
        this.canvas.setActiveObject(text);
        this.saveState();
    }

    /**
     * Filters dataset groups and items based on the current search query.
     * Updates the `filteredDataSetGroups` accordingly.
     */
    public filterDatasets(): void {
        if (!this.datasetSearchQuery) {
            this.filteredDataSetGroups = this.dataSetGroups.map((group) => ({
                ...group,
                expanded: group.expanded,
                datasets: [...group.datasets],
            }));
            return;
        }

        const query = this.datasetSearchQuery.toLowerCase();

        this.filteredDataSetGroups = this.dataSetGroups.map((group) => {
            const filteredDatasets = group.datasets.filter(
                (dataset) => dataset.name.toLowerCase().includes(query) || dataset.value.toLowerCase().includes(query),
            );

            return {
                ...group,
                // Auto-expand groups when searching
                expanded: filteredDatasets.length > 0 || query.length > 0,
                datasets: filteredDatasets,
            };
        });
    }

    /**
     * Creates a visual alignment line on the canvas at the specified position.
     * @param orientation - Either 'horizontal' or 'vertical'
     * @param position - Position (in px) where the line should be drawn
     */
    private createAlignmentLine(orientation: 'horizontal' | 'vertical', position: number) {
        const canvasWidth = this.canvas.getWidth();
        const canvasHeight = this.canvas.getHeight();

        const lineOptions = {
            stroke: '#3b82f6',
            strokeWidth: 1,
            selectable: false,
            evented: false,
            hasControls: false,
            hasBorders: false,
            hoverCursor: 'default',
            strokeDashArray: [5, 5],
            opacity: 0.8,
        };

        let line: fabric.Line;

        if (orientation === 'horizontal') {
            line = new fabric.Line([-canvasWidth, position, canvasWidth * 2, position], lineOptions);
        } else {
            line = new fabric.Line([position, -canvasHeight, position, canvasHeight * 2], lineOptions);
        }

        this.alignmentLineObjects.push(line);
        this.canvas.add(line);
        this.canvas.moveTo(line, 9999);
    }

    /**
     * Removes all existing alignment lines from the canvas.
     */
    private clearAlignmentGuides() {
        this.alignmentLineObjects.forEach((line) => {
            this.canvas.remove(line);
        });
        this.alignmentLineObjects = [];
        this.alignmentLines = { x: null, y: null };
    }

    //#region FONTS

    /**
     * Changes the font family of all selected text objects individually.
     * @param fontFamily - The new font family to apply
     */
    public changeFontFamily(fontFamily: string): void {
        const selectedObjects = this.canvas.getActiveObjects();

        if (!selectedObjects.length) return;

        selectedObjects.forEach((obj) => {
            if (obj.type === 'textbox') {
                (obj as fabric.Textbox).set('fontFamily', fontFamily);
            }
        });

        this.textProperties.fontFamily = fontFamily;
        this.canvas.requestRenderAll();
        this.saveState();
    }
    /**
     * Handles font style button click by switching to the fonts panel.
     */
    public handleFontButtonClick(): void {
        this.activePanel = 'fonts';
        this.handleSetShowDesigner(true);
    }

    public get isActiveMultipleObjects(): boolean {
        return this.canvas?.getActiveObjects()?.length > 1;
    }
    /**
     * Increases the font size of each selected text object individually by 1, up to a maximum of 72.
     */
    public incrementFontSize(): void {
        const selectedObjects = this.canvas.getActiveObjects();

        if (!selectedObjects.length) return;

        selectedObjects.forEach((obj) => {
            if (obj.type === 'textbox') {
                const currentSize = (obj as fabric.Textbox).fontSize ?? 12;
                const newSize = Math.min(72, currentSize + 1);
                (obj as fabric.Textbox).set({ fontSize: newSize });
            }
        });

        // Update the textProperties to reflect the new font size in the input
        this.updatePropertiesPanel();
        this.canvas.requestRenderAll();
        this.saveState();
    }

    /**
     * Decreases the font size of each selected text object individually by 1, down to a minimum of 8.
     */
    public decrementFontSize(): void {
        const selectedObjects = this.canvas.getActiveObjects();

        if (!selectedObjects.length) return;

        selectedObjects.forEach((obj) => {
            if (obj.type === 'textbox') {
                const currentSize = (obj as fabric.Textbox).fontSize ?? 12;
                const newSize = Math.max(8, currentSize - 1);
                (obj as fabric.Textbox).set({ fontSize: newSize });
            }
        });

        // Update the textProperties to reflect the new font size in the input
        this.updatePropertiesPanel();
        this.canvas.requestRenderAll();
        this.saveState();
    }
    //#endregion FONTS

    //#region  SHAPES

    /**
     * Increases the stroke width of the selected shape, up to 10.
     */
    public incrementStrokeWidth(): void {
        this.shapeProperties.strokeWidth = Math.min(10, this.shapeProperties.strokeWidth + 1);
        this.updateSelectedObject();
    }

    /**
     * Decreases the stroke width of the selected shape, down to 0.
     */
    public decrementStrokeWidth(): void {
        this.shapeProperties.strokeWidth = Math.max(0, this.shapeProperties.strokeWidth - 1);
        this.updateSelectedObject();
    }

    /**
     * Opens the position panel for editing object position values.
     */
    public handlePositionButtonClick(): void {
        this.handlePanelChange('positions');
    }

    /**
     * Gets the width of the selected object, accounting for scale.
     */
    public getObjectWidth(): number | string {
        const activeObjects = this.canvas?.getActiveObjects() || [];

        if (!activeObjects.length) return 0;

        const widths = activeObjects.map((obj) => Math.round((obj.width || 0) * (obj.scaleX || 1) * 10) / 10);

        const allSame = widths.every((w) => w === widths[0]);

        return allSame ? widths[0] : '0';
    }

    /**
     * Gets the height of the selected object, accounting for scale.
     */
    public getObjectHeight(): number | string {
        const activeObjects = this.canvas?.getActiveObjects() || [];

        if (!activeObjects.length) return 0;

        const filtered = activeObjects.filter((obj) => obj.type !== 'textbox' && obj.type !== 'text');
        if (!filtered.length) return 0;

        const heights = filtered.map((obj) => Math.round((obj.height || 0) * (obj.scaleY || 1) * 10) / 10);

        const allSame = heights.every((h) => h === heights[0]);

        return allSame ? heights[0] : '0';
    }

    addLocalAssetImageToCanvas() {
        const imagePath = 'assets/images/logo.png'; // relative to `src/`
        this.httpClient.get(imagePath, { responseType: 'blob' }).subscribe((blob) => {
            const reader = new FileReader();
            reader.onload = () => {
                const dataUrl = reader.result as string;

                fabric.Image.fromURL(dataUrl, (img) => {
                    img.set({
                        left: 100,
                        top: 100,
                        scaleX: 0.5,
                        scaleY: 0.5,
                        selectable: true,
                    });

                    this.canvas.add(img);
                    this.canvas.setActiveObject(img);
                });
            };

            reader.readAsDataURL(blob);
        });
    }

    /**
     * Computes shared editable properties across all selected objects.
     * @param objects - Fabric objects selected on canvas
     */
    private getSharedProperties(objects: fabric.Object[]): string[] {
        if (!objects || objects.length === 0) return [];

        // All objects support these basic properties
        const commonProps = new Set(['position', 'size', 'rotation', 'visibility', 'opacity', 'arrange']);

        const supportedProps: Record<string, Set<string>> = {
            textbox: new Set([
                ...commonProps,
                'fill',
                'fontSize',
                'fontFamily',
                'fontWeight',
                'fontStyle',
                'textAlign',
                'lineHeight',
                'letterSpacing',
                'typography',
            ]),
            text: new Set([
                ...commonProps,
                'fill',
                'fontSize',
                'fontFamily',
                'fontWeight',
                'fontStyle',
                'textAlign',
                'lineHeight',
                'letterSpacing',
                'typography',
            ]),
            rect: new Set([...commonProps, 'fill', 'stroke', 'strokeWidth', 'borderRadius']),
            circle: new Set([...commonProps, 'fill', 'stroke', 'strokeWidth']),
            image: new Set([...commonProps, 'stroke', 'strokeWidth', 'imageFill']),
            video: new Set([...commonProps, 'stroke', 'strokeWidth']),
            line: new Set([...commonProps, 'stroke', 'strokeWidth']),
            group: new Set([...commonProps]),
        };

        let shared = new Set<string>();
        const firstType = objects[0].type;

        if (!firstType || !supportedProps[firstType]) {
            return Array.from(commonProps); // Fallback to common properties
        }

        shared = new Set(supportedProps[firstType]);

        for (let i = 1; i < objects.length; i++) {
            const objType = objects[i].type;
            if (!objType) continue;

            const props = supportedProps[objType] || commonProps;
            shared = new Set([...shared].filter((p) => props.has(p)));
        }

        return Array.from(shared);
    }

    public get activeOpacity(): number | undefined {
        const activeObject = this.canvas.getActiveObject();
        if (!activeObject) return;
        return activeObject.opacity;
    }

    public updateOpacity(value: number): void {
        const targets = this.canvas.getActiveObjects();
        targets.forEach((obj) => {
            obj.set({ opacity: value });
        });

        this.canvas.renderAll();
        this.saveState();
    }

    public handleOpacityChange(event: Event): void {
        const target = event.target as HTMLInputElement;
        const value = parseFloat(target.value);
        this.updateOpacity(value);
    }

    public handleImageFitChange(event: Event): void {
        const target = event.target as HTMLSelectElement;
        const value = target.value;
        this.setImageFit(value);
    }

    public setImageFit(fitType: string): void {
        const targets = this.canvas.getActiveObjects().filter((obj) => obj.type === 'image');

        targets.forEach((obj) => {
            const image = obj as fabric.Image;
            // Store the fit type on the image object for tracking
            (image as any).imageFitMode = fitType;

            switch (fitType) {
                case 'cover':
                    // Implement cover logic
                    break;
                case 'contain':
                    // Implement contain logic
                    break;
                case 'fill':
                    // Implement fill logic
                    break;
                case 'original':
                    image.set({ scaleX: 1, scaleY: 1 });
                    break;
            }
            image.setCoords();
        });

        // Update the current image fit mode for UI
        this.currentImageFit = fitType;
        this.canvas.renderAll();
        this.saveState();
    }

    /**
     * Gets the current image fit mode for the selected image
     */
    public getCurrentImageFit(): string {
        const activeObject = this.canvas.getActiveObject();
        if (activeObject && activeObject.type === 'image') {
            return (activeObject as any).imageFitMode || 'cover';
        }
        return this.currentImageFit;
    }

    // Add new method for text alignment
    public setTextAlignment(alignment: 'left' | 'center' | 'right' | 'justify'): void {
        const selectedObjects = this.canvas.getActiveObjects();

        if (!selectedObjects.length) return;

        selectedObjects.forEach((obj) => {
            if (obj.type === 'textbox') {
                (obj as fabric.Textbox).set('textAlign', alignment);
            }
        });

        this.canvas.requestRenderAll();
        this.saveState();
    }

    // Panel toggle method
    public togglePanel(panel: TPanelType, event: MouseEvent): void {
        if (this.activePanel === panel) {
            this.closeFloatingPanel();
        } else {
            this.activePanel = panel;
            this.showFloatingPanel = true;

            const target = event.target as HTMLElement;
            const iconBtn = target.closest('.icon-btn') as HTMLElement;

            if (iconBtn) {
                const rect = iconBtn.getBoundingClientRect();
                this.floatingPanelPosition = {
                    x: rect.right + 15,
                    y: rect.top,
                };
            } else {
                // Fallback to original target if no .icon-btn found
                const rect = target.getBoundingClientRect();
                this.floatingPanelPosition = {
                    x: rect.right + 15,
                    y: rect.top,
                };
            }
        }
    }

    public closeFloatingPanel(): void {
        this.showFloatingPanel = false;
        this.activePanel = undefined;
    }

    public onCanvasClick(event: MouseEvent): void {
        // Get the actual Fabric object at the click position
        const pointer = this.canvas.getPointer(event);
        const target = this.canvas._searchPossibleTargets(this.canvas.getObjects(), pointer);

        // Alternative: Use the canvas's active object if clicking on it
        const activeObject = this.canvas.getActiveObject();

        // Check if we clicked on the workspace
        const workspace = this.workspace;
        if (workspace) {
            const localPointer = this.canvas.getPointer(event);
            const workspaceLeft = workspace.left || 0;
            const workspaceTop = workspace.top || 0;
            const workspaceWidth = workspace.width || 0;
            const workspaceHeight = workspace.height || 0;

            // Check if click is within workspace bounds
            const clickedOnWorkspace =
                localPointer.x >= workspaceLeft - workspaceWidth / 2 &&
                localPointer.x <= workspaceLeft + workspaceWidth / 2 &&
                localPointer.y >= workspaceTop - workspaceHeight / 2 &&
                localPointer.y <= workspaceTop + workspaceHeight / 2;

            if (clickedOnWorkspace && (!activeObject || activeObject.name !== 'clip')) {
                // Make workspace selectable and select it
                workspace.set({
                    selectable: true,
                    evented: true,
                    hasControls: false,
                    lockMovementX: true,
                    lockMovementY: true,
                });
                this.canvas.setActiveObject(workspace);
                this.canvas.requestRenderAll();
            } else if (!clickedOnWorkspace && activeObject && activeObject.name === 'clip') {
                // Clicked outside workspace while it was selected
                this.canvas.discardActiveObject();
                workspace.set({
                    selectable: false,
                    evented: false,
                });
                this.canvas.requestRenderAll();
            }
        }

        this.closeFloatingPanel();
    }

    public groupSelected(): void {
        const activeObjects = this.canvas.getActiveObjects();

        // Filter out workspace object
        const filteredObjects = activeObjects.filter((obj) => obj.name !== 'clip');

        if (filteredObjects.length < 2) return;

        this.canvas.discardActiveObject();

        // Create group with filtered objects only
        const group = new fabric.Group(filteredObjects, {
            name: this.generateShortId(),
        });

        // Remove originals from canvas
        filteredObjects.forEach((obj) => this.canvas.remove(obj));

        this.canvas.add(group);
        this.canvas.setActiveObject(group);
        this.canvas.requestRenderAll();
        this.saveState();
    }

    public async ungroupSelected(): Promise<void> {
        const activeObject = this.canvas.getActiveObject();
        if (!activeObject || activeObject.type !== 'group') return;

        const group = activeObject as fabric.Group;
        const items = group._objects ? [...group._objects] : [];

        if (items.length === 0) return;

        // Get group transformation matrix before destroying
        const groupTransform = group.calcTransformMatrix();

        // Remove the group from canvas first
        this.canvas.remove(group);

        // Process each item asynchronously
        const clonePromises = items.map(async (item) => {
            // Clone the item to avoid reference issues using proper deep cloning
            const clonedItem = await this.deepCloneObject(item);

            // Create a proper fabric.Point object
            const itemPoint = new fabric.Point(item.left || 0, item.top || 0);

            // Apply group transformation to item
            const transformedPoint = fabric.util.transformPoint(itemPoint, groupTransform);

            // Set the new position and properties
            clonedItem.set({
                left: transformedPoint.x,
                top: transformedPoint.y,
                angle: (group.angle || 0) + (item.angle || 0),
                scaleX: (group.scaleX || 1) * (item.scaleX || 1),
                scaleY: (group.scaleY || 1) * (item.scaleY || 1),
                flipX: group.flipX !== item.flipX,
                flipY: group.flipY !== item.flipY,
            });

            // Ensure the item has proper defaults
            clonedItem.set({
                selectable: true,
                evented: true,
                hasControls: true,
                hasBorders: true,
                visible: true,
                opacity: item.opacity !== undefined ? item.opacity : 1,
            });

            clonedItem.setCoords();
            this.canvas.add(clonedItem);
            return clonedItem;
        });

        await Promise.all(clonePromises);

        // Destroy the group properly
        group._restoreObjectsState();

        this.canvas.requestRenderAll();
        this.saveState();

        // Select all ungrouped items (using the cloned items added to canvas)
        const addedItems = this.canvas.getObjects().slice(-items.length);
        if (addedItems.length > 0) {
            const newSelection = new fabric.ActiveSelection(addedItems, { canvas: this.canvas });
            this.canvas.setActiveObject(newSelection);
        }
    }

    // Rotation method
    public updateRotation(): void {
        const activeObjects = this.canvas.getActiveObjects();
        activeObjects.forEach((obj) => {
            obj.set('angle', this.rotationValue);
        });
        this.canvas.requestRenderAll();
        this.saveState();
    }

    // Visibility methods
    public setVisibility(visible: boolean): void {
        const activeObjects = this.canvas.getActiveObjects();
        activeObjects.forEach((obj) => {
            obj.set('visible', visible);
        });
        this.isObjectVisible = visible;
        this.canvas.requestRenderAll();
        this.saveState();
    }

    // Color picker methods
    public toggleColorPicker(type: 'fill' | 'border' | 'text'): void {
        // Close all other pickers first
        this.showFillPicker = false;
        this.showBorderPicker = false;
        this.showTextColorPicker = false;

        // Use setTimeout to allow the current picker to close before opening
        setTimeout(() => {
            if (type === 'fill') {
                this.showFillPicker = true;
                // Trigger click on the actual color input
                setTimeout(() => {
                    const colorInput = document.querySelector(
                        '.color-picker-popup input[type="color"]',
                    ) as HTMLInputElement;
                    if (colorInput) colorInput.click();
                }, 50);
            } else if (type === 'border') {
                this.showBorderPicker = true;
                setTimeout(() => {
                    const colorInput = document.querySelector(
                        '.color-picker-popup input[type="color"]',
                    ) as HTMLInputElement;
                    if (colorInput) colorInput.click();
                }, 50);
            } else if (type === 'text') {
                this.showTextColorPicker = true;
                setTimeout(() => {
                    const colorInput = document.querySelector(
                        '.color-picker-popup input[type="color"]',
                    ) as HTMLInputElement;
                    if (colorInput) colorInput.click();
                }, 50);
            }
        }, 10);
    }

    public getCurrentFillColor(): string {
        const activeObject = this.canvas.getActiveObject();
        if (activeObject) {
            return (activeObject.fill as string) || '#ffffff';
        }
        return this.fillColor;
    }

    public updateFillColor(): void {
        const activeObjects = this.canvas.getActiveObjects();

        if (!activeObjects || activeObjects.length === 0) {
            return;
        }

        // Batch the updates to prevent unnecessary re-renders
        let hasChanges = false;

        activeObjects.forEach((obj) => {
            // Allow fill color change for workspace and shapes
            if (obj.name === 'clip' || obj.type === 'rect' || obj.type === 'circle') {
                // Only update if color is actually different
                if (obj.fill !== this.fillColor) {
                    obj.set('fill', this.fillColor);
                    hasChanges = true;
                }
            }
        });

        // Only render and save if there were actual changes
        if (hasChanges) {
            this.canvas.requestRenderAll();
            this.saveState();
        }
    }

    public handleFileUpload(event: Event): void {
        const input = event.target as HTMLInputElement;
        if (!input.files || input.files.length === 0) return;

        const files = Array.from(input.files);

        files.forEach((file) => {
            const reader = new FileReader();

            reader.onload = (e) => {
                const url = e.target?.result as string;

                if (this.activeMediaTab === 'images') {
                    // Add to images array
                    this.images.push(url);
                    // Optionally add to canvas immediately
                    this.addMedia({ type: 'media', url });
                } else if (this.activeMediaTab === 'videos') {
                    // Add to videos array
                    this.videos.push(url);
                    // Optionally add to canvas immediately
                    this.addMedia({ type: 'video', url });
                }
            };

            if (file.type.startsWith('image/')) {
                reader.readAsDataURL(file);
            } else if (file.type.startsWith('video/')) {
                reader.readAsDataURL(file);
            }
        });

        // Reset input
        input.value = '';
    }

    public clean(): void {
        if (confirm('Are you sure you want to restart? This will clear all objects from the canvas.')) {
            // Clear all objects except workspace
            const workspace = this.workspace;
            this.canvas.clear();

            if (workspace) {
                workspace.set('fill', '#ffffff');

                this.canvas.add(workspace);
            }

            // Clear undo/redo stacks
            this.undoStack.set([]);
            this.redoStack.set([]);

            // Reset properties
            this.activePanel = undefined;
            this.showFloatingPanel = false;

            this.canvas.requestRenderAll();
            this.saveState();

            /*
              const initialWorkspace = new fabric.Rect({
                width: this.canvasWidth,
                height: this.canvasHeight,
                name: 'clip',
                fill: 'white',
                selectable: false,
                hasControls: false,
                evented: true,
                lockMovementX: true,
                lockMovementY: true,
                lockScalingX: true,
                lockScalingY: true,
                lockRotation: true,
                hoverCursor: 'pointer',
                borderColor: '#3b82f6',
                shadow: new fabric.Shadow({ color: 'rgba(0,0,0,0.8)', blur: 5 }),
            });
            */
        }
    }

    public restart(): void {
        if (confirm('Are you sure you want to restart? This will go back to the last objects from the canvas.')) {
            // // Clear all objects except workspace
            // const workspace = this.workspace;
            // this.canvas.clear();

            // if (workspace) {
            //     this.canvas.add(workspace);
            // }

            // // Reset canvas background
            // this.canvas.backgroundColor = '#2b2d42';

            // // Clear undo/redo stacks
            // this.undoStack.set([]);
            // this.redoStack.set([]);

            // // Reset properties
            // this.activePanel = undefined;
            // this.showFloatingPanel = false;

            // this.canvas.requestRenderAll();
            // this.saveState();

            this.designerService.getDesignerFromLocalStorage(this.workspace, this.canvas, this.applyContainerZoom);
        }
    }

    public updateTextProperty(property: string, value: any): void {
        const selectedObjects = this.canvas.getActiveObjects();

        selectedObjects.forEach((obj) => {
            if (obj.type === 'textbox') {
                (obj as fabric.Textbox).set(property as any, value);
            }
        });

        this.canvas.requestRenderAll();
        this.saveState();
    }

    public isSelectedTextPlaceholder(): boolean {
        if (!this.canvas) return false;
        const selectedObject = this.canvas.getActiveObject();
        return (
            selectedObject !== null &&
            (selectedObject?.type === 'textbox' || selectedObject?.type === 'text') &&
            (selectedObject as TFabricTextWithNews | TFabricTextboxWithNews).newsReference !== undefined
        );
    }

    public getSelectedObjectNewsReference(): string {
        if (!this.canvas) return 'title';
        const selectedObject = this.canvas.getActiveObject();
        if (selectedObject !== null && this.isSelectedTextPlaceholder()) {
            return (selectedObject as TFabricTextWithNews | TFabricTextboxWithNews).newsReference || 'title';
        }
        return 'title';
    }

    public updateNewsReference(event: any): void {
        if (!this.canvas) return;
        const selectedObject = this.canvas.getActiveObject();
        const value = event.target.value;

        if (selectedObject !== null && this.isSelectedTextPlaceholder()) {
            (selectedObject as TFabricTextWithNews | TFabricTextboxWithNews).newsReference = value;
            this.canvas.requestRenderAll();
            this.saveState();
        }
    }

    public getRandomArticle(): Article | null {
        return this.rssArticles.length > 0
            ? this.rssArticles[Math.floor(Math.random() * this.rssArticles.length)]
            : null;
    }

    public onArticleUuidChange(event: any): void {
        const uuid = event.target.value;
        this.articleUuid = uuid;

        // Save to localStorage
        localStorage.setItem('articleUuid', uuid);

        // Fetch articles from the new UUID (with debounce to avoid too many calls)
        if (uuid && uuid.length >= 36) { // UUID should be 36 characters
            this.fetchArticlesByUuid(uuid);
        }
    }


    private fetchArticlesByUuid(uuid: string): void {
        this.parserService.getRssArticles(uuid).subscribe({
            next: (response) => {
                this.rssArticles = response.articles || [];
                console.log('Articles fetched for UUID:', uuid, this.rssArticles);
            },
            error: (error) => {
                console.error('Error fetching articles for UUID:', uuid, error);
                this.rssArticles = [];
            },
        });
    }

    public handleFontUpload(event: Event): void {
        const input = event.target as HTMLInputElement;
        if (!input.files || input.files.length === 0) return;

        const file = input.files[0];
        const reader = new FileReader();

        reader.onload = (e) => {
            const fontUrl = e.target?.result as string;
            const fontName = file.name.replace(/\.[^/.]+$/, ''); // Remove extension

            // Create @font-face rule
            const style = document.createElement('style');
            style.innerHTML = `
            @font-face {
                font-family: '${fontName}';
                src: url('${fontUrl}') format('${this.getFontFormat(file.name)}');
            }
        `;
            document.head.appendChild(style);

            // Store font info
            this.uploadedFonts.push({
                name: fontName,
                url: fontUrl,
                file: file,
            });

            // Add to font families list
            if (!this.fontFamilies.includes(fontName)) {
                this.fontFamilies.push(fontName);
            }
        };

        reader.readAsDataURL(file);
        input.value = ''; // Reset input
    }

    private getFontFormat(filename: string): string {
        const ext = filename.split('.').pop()?.toLowerCase();
        switch (ext) {
            case 'ttf':
                return 'truetype';
            case 'otf':
                return 'opentype';
            case 'woff':
                return 'woff';
            case 'woff2':
                return 'woff2';
            default:
                return 'truetype';
        }
    }

    public applyUploadedFont(font: { name: string; url: string; file: File }): void {
        this.changeFontFamily(font.name);
    }

    // Add click outside directive or use a library like ng-click-outside
    @HostListener('document:click', ['$event'])
    handleClickOutside(event: MouseEvent): void {
        const floatingPanel = document.querySelector('.floating-panel');
        const iconBar = document.querySelector('.left-icon-bar');
        const target = event.target as HTMLElement;

        // Check if the click is within a dataset group header
        const isWithinDatasetGroupHeader =
            target?.closest('.fa-chevron-right') !== null || target?.closest('.fa-chevron-down') !== null;

        if (
            this.showFloatingPanel &&
            floatingPanel &&
            !floatingPanel.contains(target) &&
            iconBar &&
            !iconBar.contains(target) &&
            !isWithinDatasetGroupHeader
        ) {
            this.closeFloatingPanel();
        }

        // Handle other dropdowns
        const dropdown = document.querySelector('.opacity-slider-container');
        const toggleButton = document.querySelector('.opacity-toggle-button');

        if (
            this.showOpacityDropdown &&
            dropdown &&
            !dropdown.contains(target) &&
            (!toggleButton || !toggleButton.contains(target))
        ) {
            this.showOpacityDropdown = false;
        }
    }

    private verticalLines: any[] = [];
    private horizontalLines: any[] = [];
    private aligningLineOffset = 5;
    private aligningLineMargin = 4;
    private aligningLineWidth = 1;
    private aligningLineColor = '#9333ea';
    private viewportTransform: any;
    private zoom = 1;

    private setupAlignmentGuides() {
        // Store viewport transform on mouse down
        this.canvas.on('mouse:down', () => {
            this.viewportTransform = this.canvas.viewportTransform;
            this.zoom = this.canvas.getZoom();
        });

        this.canvas.on('object:moving', (e) => {
            this.handleObjectMoving(e);
        });

        this.canvas.on('before:render', () => {
            //@ts-ignore
            if (this.canvas.contextTop) {
                //@ts-ignore
                this.canvas.clearContext(this.canvas.contextTop);
            }
        });

        this.canvas.on('after:render', () => {
            const ctx = this.canvas.getSelectionContext();

            // Draw vertical lines
            for (let i = this.verticalLines.length; i--; ) {
                this.drawVerticalLine(ctx, this.verticalLines[i]);
            }

            // Draw horizontal lines
            for (let i = this.horizontalLines.length; i--; ) {
                this.drawHorizontalLine(ctx, this.horizontalLines[i]);
            }

            // Clear arrays after drawing
            this.verticalLines.length = 0;
            this.horizontalLines.length = 0;
        });

        this.canvas.on('mouse:up', () => {
            this.verticalLines.length = 0;
            this.horizontalLines.length = 0;
            this.canvas.renderAll();
        });
    }

    private drawVerticalLine(ctx: CanvasRenderingContext2D, coords: any) {
        this.drawLine(
            ctx,
            coords.x + 0.5,
            coords.y1 > coords.y2 ? coords.y2 : coords.y1,
            coords.x + 0.5,
            coords.y2 > coords.y1 ? coords.y2 : coords.y1,
        );
    }

    private drawHorizontalLine(ctx: CanvasRenderingContext2D, coords: any) {
        this.drawLine(
            ctx,
            coords.x1 > coords.x2 ? coords.x2 : coords.x1,
            coords.y + 0.5,
            coords.x2 > coords.x1 ? coords.x2 : coords.x1,
            coords.y + 0.5,
        );
    }

    private drawLine(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
        ctx.save();
        ctx.lineWidth = this.aligningLineWidth;
        ctx.strokeStyle = this.aligningLineColor;
        ctx.beginPath();
        ctx.moveTo(x1 * this.zoom + this.viewportTransform[4], y1 * this.zoom + this.viewportTransform[5]);
        ctx.lineTo(x2 * this.zoom + this.viewportTransform[4], y2 * this.zoom + this.viewportTransform[5]);
        ctx.stroke();
        ctx.restore();
    }

    private isInRange(value1: number, value2: number): boolean {
        value1 = Math.round(value1);
        value2 = Math.round(value2);
        for (let i = value1 - this.aligningLineMargin, len = value1 + this.aligningLineMargin; i <= len; i++) {
            if (i === value2) {
                return true;
            }
        }
        return false;
    }

    private handleObjectMoving(e: fabric.IEvent) {
        const activeObject = e.target;
        if (!activeObject) return;

        const canvasObjects = this.canvas.getObjects().filter((obj) => obj.name !== 'clip');
        const activeObjectCenter = activeObject.getCenterPoint();
        const activeObjectLeft = activeObjectCenter.x;
        const activeObjectTop = activeObjectCenter.y;
        const activeObjectBoundingRect = activeObject.getBoundingRect();
        const activeObjectHeight = activeObjectBoundingRect.height / this.viewportTransform[3];
        const activeObjectWidth = activeObjectBoundingRect.width / this.viewportTransform[0];

        let horizontalInTheRange = false;
        let verticalInTheRange = false;

        //@ts-ignore
        const transform = this.canvas._currentTransform;
        if (!transform) return;

        for (let i = canvasObjects.length; i--; ) {
            if (canvasObjects[i] === activeObject) continue;

            const objectCenter = canvasObjects[i].getCenterPoint();
            const objectLeft = objectCenter.x;
            const objectTop = objectCenter.y;
            const objectBoundingRect = canvasObjects[i].getBoundingRect();
            const objectHeight = objectBoundingRect.height / this.viewportTransform[3];
            const objectWidth = objectBoundingRect.width / this.viewportTransform[0];

            // Right side of active object to left side of target
            if (this.isInRange(activeObjectLeft + activeObjectWidth / 2, objectLeft - objectWidth / 2)) {
                verticalInTheRange = true;
                this.verticalLines.push({
                    x: objectLeft - objectWidth / 2,
                    y1:
                        objectTop < activeObjectTop
                            ? objectTop - objectHeight / 2 - this.aligningLineOffset
                            : objectTop + objectHeight / 2 + this.aligningLineOffset,
                    y2:
                        activeObjectTop > objectTop
                            ? activeObjectTop + activeObjectHeight / 2 + this.aligningLineOffset
                            : activeObjectTop - activeObjectHeight / 2 - this.aligningLineOffset,
                });
                activeObject.setPositionByOrigin(
                    new fabric.Point(objectLeft - objectWidth / 2 - activeObjectWidth / 2, activeObjectTop),
                    'center',
                    'center',
                );
            }

            // Left side of active object to right side of target
            if (this.isInRange(activeObjectLeft - activeObjectWidth / 2, objectLeft + objectWidth / 2)) {
                verticalInTheRange = true;
                this.verticalLines.push({
                    x: objectLeft + objectWidth / 2,
                    y1:
                        objectTop < activeObjectTop
                            ? objectTop - objectHeight / 2 - this.aligningLineOffset
                            : objectTop + objectHeight / 2 + this.aligningLineOffset,
                    y2:
                        activeObjectTop > objectTop
                            ? activeObjectTop + activeObjectHeight / 2 + this.aligningLineOffset
                            : activeObjectTop - activeObjectHeight / 2 - this.aligningLineOffset,
                });
                activeObject.setPositionByOrigin(
                    new fabric.Point(objectLeft + objectWidth / 2 + activeObjectWidth / 2, activeObjectTop),
                    'center',
                    'center',
                );
            }

            // Bottom of target to top of active object
            if (this.isInRange(objectTop + objectHeight / 2, activeObjectTop - activeObjectHeight / 2)) {
                horizontalInTheRange = true;
                this.horizontalLines.push({
                    y: objectTop + objectHeight / 2,
                    x1:
                        objectLeft < activeObjectLeft
                            ? objectLeft - objectWidth / 2 - this.aligningLineOffset
                            : objectLeft + objectWidth / 2 + this.aligningLineOffset,
                    x2:
                        activeObjectLeft > objectLeft
                            ? activeObjectLeft + activeObjectWidth / 2 + this.aligningLineOffset
                            : activeObjectLeft - activeObjectWidth / 2 - this.aligningLineOffset,
                });
                activeObject.setPositionByOrigin(
                    new fabric.Point(activeObjectLeft, objectTop + objectHeight / 2 + activeObjectHeight / 2),
                    'center',
                    'center',
                );
            }

            // Top of target to bottom of active object
            if (this.isInRange(objectTop - objectHeight / 2, activeObjectTop + activeObjectHeight / 2)) {
                horizontalInTheRange = true;
                this.horizontalLines.push({
                    y: objectTop - objectHeight / 2,
                    x1:
                        objectLeft < activeObjectLeft
                            ? objectLeft - objectWidth / 2 - this.aligningLineOffset
                            : objectLeft + objectWidth / 2 + this.aligningLineOffset,
                    x2:
                        activeObjectLeft > objectLeft
                            ? activeObjectLeft + activeObjectWidth / 2 + this.aligningLineOffset
                            : activeObjectLeft - activeObjectWidth / 2 - this.aligningLineOffset,
                });
                activeObject.setPositionByOrigin(
                    new fabric.Point(activeObjectLeft, objectTop - objectHeight / 2 - activeObjectHeight / 2),
                    'center',
                    'center',
                );
            }

            // Center alignments
            if (this.isInRange(objectLeft, activeObjectLeft)) {
                verticalInTheRange = true;
                this.verticalLines.push({
                    x: objectLeft,
                    y1:
                        objectTop < activeObjectTop
                            ? objectTop - objectHeight / 2 - this.aligningLineOffset
                            : objectTop + objectHeight / 2 + this.aligningLineOffset,
                    y2:
                        activeObjectTop > objectTop
                            ? activeObjectTop + activeObjectHeight / 2 + this.aligningLineOffset
                            : activeObjectTop - activeObjectHeight / 2 - this.aligningLineOffset,
                });
                activeObject.setPositionByOrigin(new fabric.Point(objectLeft, activeObjectTop), 'center', 'center');
            }

            // Left edge alignment
            if (this.isInRange(objectLeft - objectWidth / 2, activeObjectLeft - activeObjectWidth / 2)) {
                verticalInTheRange = true;
                this.verticalLines.push({
                    x: objectLeft - objectWidth / 2,
                    y1:
                        objectTop < activeObjectTop
                            ? objectTop - objectHeight / 2 - this.aligningLineOffset
                            : objectTop + objectHeight / 2 + this.aligningLineOffset,
                    y2:
                        activeObjectTop > objectTop
                            ? activeObjectTop + activeObjectHeight / 2 + this.aligningLineOffset
                            : activeObjectTop - activeObjectHeight / 2 - this.aligningLineOffset,
                });
                activeObject.setPositionByOrigin(
                    new fabric.Point(objectLeft - objectWidth / 2 + activeObjectWidth / 2, activeObjectTop),
                    'center',
                    'center',
                );
            }

            // Right edge alignment
            if (this.isInRange(objectLeft + objectWidth / 2, activeObjectLeft + activeObjectWidth / 2)) {
                verticalInTheRange = true;
                this.verticalLines.push({
                    x: objectLeft + objectWidth / 2,
                    y1:
                        objectTop < activeObjectTop
                            ? objectTop - objectHeight / 2 - this.aligningLineOffset
                            : objectTop + objectHeight / 2 + this.aligningLineOffset,
                    y2:
                        activeObjectTop > objectTop
                            ? activeObjectTop + activeObjectHeight / 2 + this.aligningLineOffset
                            : activeObjectTop - activeObjectHeight / 2 - this.aligningLineOffset,
                });
                activeObject.setPositionByOrigin(
                    new fabric.Point(objectLeft + objectWidth / 2 - activeObjectWidth / 2, activeObjectTop),
                    'center',
                    'center',
                );
            }

            // Horizontal center alignment
            if (this.isInRange(objectTop, activeObjectTop)) {
                horizontalInTheRange = true;
                this.horizontalLines.push({
                    y: objectTop,
                    x1:
                        objectLeft < activeObjectLeft
                            ? objectLeft - objectWidth / 2 - this.aligningLineOffset
                            : objectLeft + objectWidth / 2 + this.aligningLineOffset,
                    x2:
                        activeObjectLeft > objectLeft
                            ? activeObjectLeft + activeObjectWidth / 2 + this.aligningLineOffset
                            : activeObjectLeft - activeObjectWidth / 2 - this.aligningLineOffset,
                });
                activeObject.setPositionByOrigin(new fabric.Point(activeObjectLeft, objectTop), 'center', 'center');
            }

            // Top edge alignment
            if (this.isInRange(objectTop - objectHeight / 2, activeObjectTop - activeObjectHeight / 2)) {
                horizontalInTheRange = true;
                this.horizontalLines.push({
                    y: objectTop - objectHeight / 2,
                    x1:
                        objectLeft < activeObjectLeft
                            ? objectLeft - objectWidth / 2 - this.aligningLineOffset
                            : objectLeft + objectWidth / 2 + this.aligningLineOffset,
                    x2:
                        activeObjectLeft > objectLeft
                            ? activeObjectLeft + activeObjectWidth / 2 + this.aligningLineOffset
                            : activeObjectLeft - activeObjectWidth / 2 - this.aligningLineOffset,
                });
                activeObject.setPositionByOrigin(
                    new fabric.Point(activeObjectLeft, objectTop - objectHeight / 2 + activeObjectHeight / 2),
                    'center',
                    'center',
                );
            }

            // Bottom edge alignment
            if (this.isInRange(objectTop + objectHeight / 2, activeObjectTop + activeObjectHeight / 2)) {
                horizontalInTheRange = true;
                this.horizontalLines.push({
                    y: objectTop + objectHeight / 2,
                    x1:
                        objectLeft < activeObjectLeft
                            ? objectLeft - objectWidth / 2 - this.aligningLineOffset
                            : objectLeft + objectWidth / 2 + this.aligningLineOffset,
                    x2:
                        activeObjectLeft > objectLeft
                            ? activeObjectLeft + activeObjectWidth / 2 + this.aligningLineOffset
                            : activeObjectLeft - activeObjectWidth / 2 - this.aligningLineOffset,
                });
                activeObject.setPositionByOrigin(
                    new fabric.Point(activeObjectLeft, objectTop + objectHeight / 2 - activeObjectHeight / 2),
                    'center',
                    'center',
                );
            }
        }

        // Workspace edge snapping
        const workspace = this.workspace;
        if (workspace && activeObject.name !== 'clip') {
            const workspaceCenter = workspace.getCenterPoint();
            const workspaceLeft = workspaceCenter.x - workspace.width! / 2;
            const workspaceRight = workspaceCenter.x + workspace.width! / 2;
            const workspaceTop = workspaceCenter.y - workspace.height! / 2;
            const workspaceBottom = workspaceCenter.y + workspace.height! / 2;

            // Snap to left edge of workspace
            if (this.isInRange(activeObjectLeft - activeObjectWidth / 2, workspaceLeft)) {
                verticalInTheRange = true;
                this.verticalLines.push({
                    x: workspaceLeft,
                    y1: workspaceTop - this.aligningLineOffset,
                    y2: workspaceBottom + this.aligningLineOffset,
                });
                activeObject.setPositionByOrigin(
                    new fabric.Point(workspaceLeft + activeObjectWidth / 2, activeObjectTop),
                    'center',
                    'center',
                );
            }

            // Snap to right edge of workspace
            if (this.isInRange(activeObjectLeft + activeObjectWidth / 2, workspaceRight)) {
                verticalInTheRange = true;
                this.verticalLines.push({
                    x: workspaceRight,
                    y1: workspaceTop - this.aligningLineOffset,
                    y2: workspaceBottom + this.aligningLineOffset,
                });
                activeObject.setPositionByOrigin(
                    new fabric.Point(workspaceRight - activeObjectWidth / 2, activeObjectTop),
                    'center',
                    'center',
                );
            }

            // Snap to top edge of workspace
            if (this.isInRange(activeObjectTop - activeObjectHeight / 2, workspaceTop)) {
                horizontalInTheRange = true;
                this.horizontalLines.push({
                    y: workspaceTop,
                    x1: workspaceLeft - this.aligningLineOffset,
                    x2: workspaceRight + this.aligningLineOffset,
                });
                activeObject.setPositionByOrigin(
                    new fabric.Point(activeObjectLeft, workspaceTop + activeObjectHeight / 2),
                    'center',
                    'center',
                );
            }

            // Snap to bottom edge of workspace
            if (this.isInRange(activeObjectTop + activeObjectHeight / 2, workspaceBottom)) {
                horizontalInTheRange = true;
                this.horizontalLines.push({
                    y: workspaceBottom,
                    x1: workspaceLeft - this.aligningLineOffset,
                    x2: workspaceRight + this.aligningLineOffset,
                });
                activeObject.setPositionByOrigin(
                    new fabric.Point(activeObjectLeft, workspaceBottom - activeObjectHeight / 2),
                    'center',
                    'center',
                );
            }

            // Snap to center lines of workspace
            if (this.isInRange(activeObjectLeft, workspaceCenter.x)) {
                verticalInTheRange = true;
                this.verticalLines.push({
                    x: workspaceCenter.x,
                    y1: workspaceTop - this.aligningLineOffset,
                    y2: workspaceBottom + this.aligningLineOffset,
                });
                activeObject.setPositionByOrigin(
                    new fabric.Point(workspaceCenter.x, activeObjectTop),
                    'center',
                    'center',
                );
            }

            if (this.isInRange(activeObjectTop, workspaceCenter.y)) {
                horizontalInTheRange = true;
                this.horizontalLines.push({
                    y: workspaceCenter.y,
                    x1: workspaceLeft - this.aligningLineOffset,
                    x2: workspaceRight + this.aligningLineOffset,
                });
                activeObject.setPositionByOrigin(
                    new fabric.Point(activeObjectLeft, workspaceCenter.y),
                    'center',
                    'center',
                );
            }
        }

        if (!horizontalInTheRange) {
            this.horizontalLines.length = 0;
        }

        if (!verticalInTheRange) {
            this.verticalLines.length = 0;
        }
    }
}
