import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { Room } from '../types';
import { resolvePanoramaUrl, extractGoogleDriveId } from '../utils/googleDrive';
import {
  Maximize,
  Minimize,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Compass,
  Loader2,
  Sparkles,
} from 'lucide-react';

interface VrViewerProps {
  room: Room;
  onNavigateRoom?: (roomId: string) => void;
  adjacentRooms?: { id: string; name: string }[];
  onViewChange?: (yaw: number, fov: number) => void;
}

const getRoomInitialYaw = (room: Room): number => {
  const raw =
    typeof room.initialYaw === 'number' && Number.isFinite(room.initialYaw)
      ? room.initialYaw
      : 0;
  return Math.round(((raw % 360) + 360) % 360) % 360;
};

const getRoomInitialFov = (room: Room): number => {
  const raw =
    typeof room.initialFov === 'number' && Number.isFinite(room.initialFov)
      ? room.initialFov
      : 55;
  return Math.round(Math.min(85, Math.max(35, raw)));
};

export const VrViewer: React.FC<VrViewerProps> = ({
  room,
  onNavigateRoom,
  adjacentRooms = [],
  onViewChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [currentFov, setCurrentFov] = useState<number>(() => getRoomInitialFov(room));
  const [currentYawDeg, setCurrentYawDeg] = useState<number>(() => getRoomInitialYaw(room));
  const [isUsingFallback, setIsUsingFallback] = useState<boolean>(false);

  // Three.js internal references
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sphereMeshRef = useRef<THREE.Mesh | null>(null);
  const animFrameIdRef = useRef<number | null>(null);

  // Interaction coordinates
  const isUserInteracting = useRef<boolean>(false);
  const onPointerDownPointerX = useRef<number>(0);
  const onPointerDownPointerY = useRef<number>(0);
  const lon = useRef<number>(getRoomInitialYaw(room));
  const lat = useRef<number>(0);
  const onPointerDownLon = useRef<number>(0);
  const onPointerDownLat = useRef<number>(0);
  const phi = useRef<number>(0);
  const theta = useRef<number>(0);

  // Notify parent when rounded yaw or FOV changes
  useEffect(() => {
    onViewChange?.(currentYawDeg, currentFov);
  }, [currentYawDeg, currentFov, onViewChange]);

  // Initialize Three.js scene once
  useEffect(() => {
    if (!containerRef.current || !canvasRef.current) return;

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    // 1. Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // 2. Camera (Initial FOV from room or default 55°)
    const camera = new THREE.PerspectiveCamera(getRoomInitialFov(room), width / height, 1, 1100);
    cameraRef.current = camera;

    // 3. Sphere Geometry (Inverted normals)
    const geometry = new THREE.SphereGeometry(500, 60, 40);
    geometry.scale(-1, 1, 1);

    // Initial placeholder material
    const material = new THREE.MeshBasicMaterial({
      color: 0x1a1a1a,
    });
    const sphere = new THREE.Mesh(geometry, material);
    scene.add(sphere);
    sphereMeshRef.current = sphere;

    // 4. WebGL Renderer
    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    rendererRef.current = renderer;

    // 5. Animation Loop
    const animate = () => {
      animFrameIdRef.current = requestAnimationFrame(animate);

      // Constrain vertical pitch
      lat.current = Math.max(-85, Math.min(85, lat.current));

      phi.current = THREE.MathUtils.degToRad(90 - lat.current);
      theta.current = THREE.MathUtils.degToRad(lon.current);

      const targetX = 500 * Math.sin(phi.current) * Math.cos(theta.current);
      const targetY = 500 * Math.cos(phi.current);
      const targetZ = 500 * Math.sin(phi.current) * Math.sin(theta.current);

      camera.lookAt(targetX, targetY, targetZ);
      renderer.render(scene, camera);

      // Update heading degrees (0-359)
      const normalizedYaw = Math.round(((lon.current % 360) + 360) % 360) % 360;
      setCurrentYawDeg(normalizedYaw);
    };

    animate();

    // 6. Handle Resize
    const handleResize = () => {
      if (!containerRef.current || !cameraRef.current || !rendererRef.current) return;
      const newWidth = containerRef.current.clientWidth;
      const newHeight = containerRef.current.clientHeight;
      if (newWidth === 0 || newHeight === 0) return;
      cameraRef.current.aspect = newWidth / newHeight;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(newWidth, newHeight);
    };

    window.addEventListener('resize', handleResize);

    const resizeObserver = new ResizeObserver(() => {
      handleResize();
    });
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      resizeObserver.disconnect();
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
      renderer.dispose();
      geometry.dispose();
      material.dispose();
    };
  }, []);

  // Apply saved initial orientation & FOV whenever active room or its saved initial viewpoint changes
  useEffect(() => {
    const targetYaw = getRoomInitialYaw(room);
    const targetFov = getRoomInitialFov(room);

    lon.current = targetYaw;
    lat.current = 0;
    setCurrentYawDeg(targetYaw);

    if (cameraRef.current) {
      cameraRef.current.fov = targetFov;
      cameraRef.current.updateProjectionMatrix();
    }
    setCurrentFov(targetFov);
  }, [room.id, room.initialYaw, room.initialFov]);

  // Load Panorama Texture whenever Room panorama changes
  useEffect(() => {
    if (!sphereMeshRef.current) return;

    setIsLoading(true);
    setIsUsingFallback(false);

    const textureLoader = new THREE.TextureLoader();
    textureLoader.setCrossOrigin('anonymous');

    // Helper to apply texture with smooth transition
    const applyTexture = (texture: THREE.Texture, fallback: boolean) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.generateMipmaps = false;

      if (sphereMeshRef.current) {
        const prevMaterial = sphereMeshRef.current.material as THREE.MeshBasicMaterial;
        if (prevMaterial.map) {
          prevMaterial.map.dispose();
        }
        prevMaterial.dispose();

        const newMaterial = new THREE.MeshBasicMaterial({
          map: texture,
        });
        sphereMeshRef.current.material = newMaterial;
      }
      setIsUsingFallback(fallback);
      setIsLoading(false);
    };

    // Determine reliable permanent fallback image path based on space type
    const getStaticFallbackUrl = (name: string): string => {
      const lower = name.toLowerCase();
      if (lower.includes('주방') || lower.includes('키친') || lower.includes('kitchen')) return '/panoramas/kitchen.jpg';
      if (lower.includes('침실') || lower.includes('베드') || lower.includes('bedroom')) return '/panoramas/bedroom.jpg';
      if (lower.includes('현관') || lower.includes('복도') || lower.includes('entrance')) return '/panoramas/entrance.jpg';
      if (lower.includes('욕실') || lower.includes('바스') || lower.includes('spa') || lower.includes('bath')) return '/panoramas/bath.jpg';
      return '/panoramas/living.jpg';
    };

    // Try primary URL first (resolves Google Drive sharing links to direct CORS image stream)
    const primaryUrl = resolvePanoramaUrl(room.panoramaUrl);
    const gdriveId = extractGoogleDriveId(room.panoramaUrl);

    textureLoader.load(
      primaryUrl,
      (texture) => {
        applyTexture(texture, false);
      },
      undefined,
      () => {
        // If primary load failed and this is Google Drive, try Google Drive high-res thumbnail endpoint
        if (gdriveId) {
          const gdriveAltUrl = `https://drive.google.com/thumbnail?id=${gdriveId}&sz=w4000`;
          textureLoader.load(
            gdriveAltUrl,
            (tex) => {
              applyTexture(tex, false);
            },
            undefined,
            () => {
              console.warn('Google Drive image load error. Falling back to static high-res panorama.');
              const fallbackUrl = getStaticFallbackUrl(room.name);
              textureLoader.load(fallbackUrl, (fallbackTex) => {
                applyTexture(fallbackTex, true);
              });
            }
          );
        } else {
          // Fallback to bundled static equirectangular panorama
          console.warn('Primary panorama load error. Falling back to static high-res panorama.');
          const fallbackUrl = getStaticFallbackUrl(room.name);
          textureLoader.load(fallbackUrl, (fallbackTex) => {
            applyTexture(fallbackTex, true);
          });
        }
      }
    );
  }, [room.panoramaUrl, room.name]);

  // Pointer Event Handlers for Drag Rotation
  const handlePointerDown = (event: React.PointerEvent) => {
    if (event.isPrimary === false) return;
    isUserInteracting.current = true;
    onPointerDownPointerX.current = event.clientX;
    onPointerDownPointerY.current = event.clientY;
    onPointerDownLon.current = lon.current;
    onPointerDownLat.current = lat.current;
    (event.target as HTMLElement).setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent) => {
    if (event.isPrimary === false) return;
    if (isUserInteracting.current) {
      lon.current =
        (onPointerDownPointerX.current - event.clientX) * 0.15 +
        onPointerDownLon.current;
      lat.current =
        (event.clientY - onPointerDownPointerY.current) * 0.15 +
        onPointerDownLat.current;
    }
  };

  const handlePointerUp = (event: React.PointerEvent) => {
    if (event.isPrimary === false) return;
    isUserInteracting.current = false;
    try {
      (event.target as HTMLElement).releasePointerCapture(event.pointerId);
    } catch {
      // ignore
    }
  };

  // Native non-passive Wheel Listener to prevent page scroll during VR FOV zoom
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onWheel = (event: WheelEvent) => {
      // Prevent browser page from scrolling while adjusting 360 VR field of view
      event.preventDefault();
      event.stopPropagation();
      if (!cameraRef.current) return;

      const newFov = Math.min(85, Math.max(35, cameraRef.current.fov + event.deltaY * 0.05));
      cameraRef.current.fov = newFov;
      cameraRef.current.updateProjectionMatrix();
      setCurrentFov(Math.round(newFov));
    };

    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      canvas.removeEventListener('wheel', onWheel);
    };
  }, []);

  // Zoom In / Out Buttons
  const handleZoom = (delta: number) => {
    if (!cameraRef.current) return;
    const newFov = Math.min(85, Math.max(35, cameraRef.current.fov + delta));
    cameraRef.current.fov = newFov;
    cameraRef.current.updateProjectionMatrix();
    setCurrentFov(Math.round(newFov));
  };

  // Reset View to room's configured initial yaw & FOV
  const handleReset = () => {
    const targetYaw = getRoomInitialYaw(room);
    const targetFov = getRoomInitialFov(room);
    lon.current = targetYaw;
    lat.current = 0;
    setCurrentYawDeg(targetYaw);
    if (cameraRef.current) {
      cameraRef.current.fov = targetFov;
      cameraRef.current.updateProjectionMatrix();
      setCurrentFov(targetFov);
    }
  };

  // Fullscreen Toggle
  const toggleFullscreen = () => {
    if (!containerRef.current) return;

    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => {
        setIsFullscreen(true);
      });
    } else {
      document.exitFullscreen().then(() => {
        setIsFullscreen(false);
      });
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`relative w-full aspect-[2/1] bg-[#111111] overflow-hidden select-none border border-[#E5E5E5] group overscroll-contain ${
        isFullscreen ? 'h-full aspect-auto' : ''
      }`}
    >
      {/* Three.js Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="w-full h-full cursor-grab active:cursor-grabbing block touch-none"
      />

      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 bg-black/70 backdrop-blur-xs flex flex-col items-center justify-center space-y-3 z-30 transition-opacity">
          <Loader2 className="w-8 h-8 text-[#9E7B5C] animate-spin" />
          <span className="text-xs font-mono tracking-widest text-[#E5E5E5] uppercase">
            LOADING 360° VR RENDERING...
          </span>
        </div>
      )}

      {/* Top Left: Active Room Label & Compass Overlay (Refined smaller text, background-free) */}
      {(() => {
        const roomDisplayName = room.name.endsWith('뷰') ? room.name : `${room.name} 뷰`;
        return (
          <div className="absolute top-4 left-4 z-20 pointer-events-none flex items-center space-x-1.5 text-white">
            <Compass
              className="w-3.5 h-3.5 text-white shrink-0 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] transition-transform duration-100 ease-out"
              style={{ transform: `rotate(${currentYawDeg}deg)` }}
            />
            <span className="text-xs sm:text-sm font-medium tracking-tight sm:tracking-normal text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] select-none">
              {room.code}. {roomDisplayName} / {currentYawDeg}°
            </span>
          </div>
        );
      })()}

      {/* Top Right: Status / Fallback Notice (if any) */}
      <div className="absolute top-4 right-4 z-20 flex items-center space-x-2 pointer-events-auto">
        {isUsingFallback && (
          <span className="text-[11px] font-mono text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] flex items-center space-x-1.5 select-none">
            <Sparkles className="w-3.5 h-3.5 text-white" />
            <span>HQ ARCHITECTURAL VIEW</span>
          </span>
        )}
      </div>

      {/* Center Guidance Hint (Fades out quickly) */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none opacity-0 group-hover:opacity-75 transition-opacity duration-300">
        <div className="px-3 py-1.5 bg-black/60 backdrop-blur-xs border border-white/20 text-white text-[11px] font-mono tracking-wider text-center">
          DRAG TO ROTATE 360° · SCROLL TO ZOOM
        </div>
      </div>

      {/* Bottom Floating Control Bar */}
      <div className="absolute bottom-4 left-4 right-4 z-20 flex items-center justify-between pointer-events-none">
        {/* Left: Quick Orientation & FOV */}
        <div className="hidden sm:flex items-center space-x-2 pointer-events-auto">
          <div className="text-white text-xs font-mono flex items-center space-x-1.5 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] select-none">
            <Compass className="w-3.5 h-3.5 text-white" />
            <span>FOV: {currentFov}°</span>
          </div>
        </div>

        {/* Right Controls: Interactive Buttons (Clean background-free white layout with drop shadow) */}
        <div className="flex items-center space-x-2.5 sm:space-x-3 pointer-events-auto ml-auto text-white">
          {/* Zoom In */}
          <button
            onClick={() => handleZoom(-8)}
            className="p-1 text-white hover:text-white/80 active:scale-95 transition-all drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] hover:scale-110 cursor-pointer"
            title="확대 (Zoom In)"
          >
            <ZoomIn className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          </button>

          {/* Zoom Out */}
          <button
            onClick={() => handleZoom(8)}
            className="p-1 text-white hover:text-white/80 active:scale-95 transition-all drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] hover:scale-110 cursor-pointer"
            title="축소 (Zoom Out)"
          >
            <ZoomOut className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          </button>

          {/* Reset View */}
          <button
            onClick={handleReset}
            className="p-1 text-white hover:text-white/80 active:scale-95 transition-all drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] hover:scale-110 cursor-pointer"
            title="시야 각도 리셋"
          >
            <RotateCcw className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          </button>

          {/* Fullscreen Toggle */}
          <button
            onClick={toggleFullscreen}
            className="p-1 text-white hover:text-white/80 active:scale-95 transition-all drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] hover:scale-110 cursor-pointer"
            title="전체화면 토글"
          >
            {isFullscreen ? (
              <Minimize className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
            ) : (
              <Maximize className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
