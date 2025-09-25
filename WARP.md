# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

This is an Angular 18 application called "ng-scaffolding" that implements a content designer tool. The project is actually titled "designer" (as seen in README.md) and serves as a "General Content Designer" application. This is a sophisticated canvas-based design application built using Angular and Fabric.js that allows users to create visual content with text, images, videos, and shapes.

## Common Commands

### Development Commands
```bash
# Start development server
npm start

# Build the project
npm run build

# Build with watch mode for development
npm run watch

# Run tests
npm test

# Format code with Prettier
npm run pretty

# Generate Angular components/services/etc
npm run ng generate component my-component
npm run ng generate service my-service
```

### Testing Commands
```bash
# Run all tests
npm test

# Run tests with coverage
npm run test -- --code-coverage

# Run tests in watch mode
npm run test -- --watch
```

### Build Commands
```bash
# Production build
npm run build

# Development build with watch
npm run watch

# Build for specific environment
npm run build -- --configuration production
```

## Architecture & Code Structure

### High-Level Architecture

The application follows a standalone component architecture using Angular 18's latest patterns:

1. **Main Application Structure**:
   - `AppComponent`: Root component that sets up FontAwesome icons and hosts the designer
   - `DesignerComponent`: The core canvas-based design interface (2300+ lines - the main feature)
   - Standalone components throughout (no NgModules)

2. **Canvas-Based Design System**:
   - Built on **Fabric.js** for canvas manipulation and object management
   - Implements a workspace concept with a background "clip" object
   - Supports text, shapes, images, videos, and grouped objects
   - Real-time visual editing with drag-and-drop, scaling, rotation

3. **State Management Pattern**:
   - **Undo/Redo System**: Uses Angular Signals for reactive undo/redo stacks
   - **Local Storage**: Automatic saving and loading of canvas state
   - **Property Management**: Separate property objects for text, shapes, and media

4. **Component Library Integration**:
   - Uses `@ncompasstv/component-pantry` (custom component library)
   - FontAwesome for extensive icon usage throughout the interface
   - Angular CDK for drag-and-drop functionality

### Key Technical Patterns

1. **Signal-Based Reactivity**:
   ```typescript
   // Undo/redo stacks using Angular Signals
   public undoStack = signal<string[]>([]);
   public redoStack = signal<string[]>([]);
   public canUndo = computed(() => this.undoStack().length > 1);
   ```

2. **Fabric.js Integration**:
   ```typescript
   // Canvas workspace with clipping
   this.canvas.clipPath = initialWorkspace;
   // Object state serialization with custom properties
   canvas.toJSON(['id', 'name', 'isMainImage', 'data', 'containerPadding'])
   ```

3. **Service Layer Architecture**:
   - `DesignerService`: Handles export (HTML, JSON), local storage persistence
   - Exports include responsive HTML generation and API integration
   - Separation of concerns between UI and data persistence

4. **Panel-Based UI System**:
   - Dynamic sidebar panels (`fonts`, `positions`, etc.)
   - Floating panels for context-sensitive tools
   - Property binding between selected objects and UI controls

### Data Flow Architecture

1. **Canvas Object Management**:
   - Objects stored with unique IDs and custom metadata
   - Z-order management with workspace always at bottom
   - Property synchronization between Fabric objects and Angular models

2. **Export System Architecture**:
   - **HTML Export**: Converts canvas to responsive HTML with inline styles
   - **JSON Export**: Structured layout data for external APIs
   - **Local Storage**: Canvas state persistence across sessions

3. **Event-Driven Updates**:
   - Fabric.js events trigger Angular state updates
   - Debounced property changes for performance
   - Change detection optimization for complex canvas operations

## Key Dependencies & Technologies

### Core Technologies
- **Angular 18**: Standalone components, signals, modern reactive patterns
- **Fabric.js**: Canvas manipulation, object management, visual editing
- **SCSS**: Styling with component-scoped styles

### Important Dependencies
- **@ncompasstv/component-pantry**: Custom component library (version 0.0.211)
- **@fortawesome/angular-fontawesome**: Icon system with extensive icon set
- **@angular/cdk**: Drag and drop functionality for layer management
- **RxJS**: Reactive programming for debounced updates and HTTP

### Development Tools
- **Prettier**: Code formatting (configured with script)
- **Husky**: Git hooks for pre-commit build validation
- **Karma + Jasmine**: Testing framework setup
- **TypeScript 5.4**: Latest TypeScript features

## Special Considerations

### Canvas Performance
- The application handles complex canvas operations with 2300+ lines in DesignerComponent
- Uses object caching and optimized rendering for performance
- Implements debounced updates for real-time property changes

### State Persistence
- Auto-saves canvas state to localStorage with `Ctrl+S`
- Maintains undo/redo history with configurable stack size (50 steps)
- Handles canvas serialization with custom properties

### Export Functionality
- Generates responsive HTML with embedded fonts and media
- API integration for layout engine at `https://n-compasstv.github.io/layout-engine/`
- Supports both preview and download modes

### Responsive Design Patterns
- Canvas zoom and viewport management for different screen sizes
- Percentage-based positioning in HTML exports
- Dynamic panel sizing based on viewport width

### Font Management
- Supports font uploads and dynamic font loading
- Google Fonts integration for standard fonts
- FontFace API usage for custom font rendering

## Development Notes

### Working with the Canvas
- The `workspace` object (name: 'clip') is special and should not be deleted
- Use `saveState()` after significant canvas changes for undo/redo
- Object selection filtering excludes workspace from multi-selections

### Adding New Features
- Follow the existing property pattern (text/shape/media properties)
- Use signals for reactive state that needs to trigger UI updates
- Implement debouncing for expensive operations (size/position changes)

### Testing Considerations
- Canvas operations may require mocking Fabric.js
- Test state persistence separately from UI interactions
- Consider viewport size variations in canvas tests