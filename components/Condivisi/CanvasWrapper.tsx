import React, { useRef, useEffect } from 'react';
import { Platform, View, StyleSheet, PanResponder, Animated } from 'react-native';
import { P } from "@/src/theme";
import { useOrizzontale } from "@/src/schermo";
import { GameEngine, TILE_SIZE, MAP_COLS, MAP_ROWS } from '../../lib/game/engine';

const { GOLD, BG } = P;

// Mondo di gioco con la leva di movimento: al centro in verticale, sotto il pollice sinistro in orizzontale
export function CanvasWrapper({ onPasso }: { onPasso: () => void }) {
  const orizzontale = useOrizzontale();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const keysRef = useRef<{ [key: string]: boolean }>({});
  const distRef = useRef(0);
  
  // Joystick State for visual movement
  const knobAnim = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (e, gesture) => {
        const { dx, dy } = gesture;
        
        // Visual knob clamping
        const limit = 30;
        const clampedX = Math.max(-limit, Math.min(limit, dx));
        const clampedY = Math.max(-limit, Math.min(limit, dy));
        
        knobAnim.setValue({ x: clampedX, y: clampedY });
        
        // Reset direzioni ad ogni movimento per evitare "lock"
        keysRef.current['arrowup'] = clampedY < -10;
        keysRef.current['arrowdown'] = clampedY > 10;
        keysRef.current['arrowleft'] = clampedX < -10;
        keysRef.current['arrowright'] = clampedX > 10;
      },
      onPanResponderRelease: () => {
        Animated.spring(knobAnim, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
        // Reset esplicito
        keysRef.current['arrowup'] = false;
        keysRef.current['arrowdown'] = false;
        keysRef.current['arrowleft'] = false;
        keysRef.current['arrowright'] = false;
      },
    })
  ).current;

  useEffect(() => {
    engineRef.current = new GameEngine();
    
    // Web Keyboard support
    const handleKeyDown = (e: KeyboardEvent) => keysRef.current[e.key.toLowerCase()] = true;
    const handleKeyUp = (e: KeyboardEvent) => keysRef.current[e.key.toLowerCase()] = false;

    if (Platform.OS === 'web') {
      window.addEventListener('keydown', handleKeyDown);
      window.addEventListener('keyup', handleKeyUp);
    }

    let animationFrameId: number;
    const render = () => {
      if (engineRef.current && canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) {
          const oldX = engineRef.current.player.x;
          const oldY = engineRef.current.player.y;
          
          engineRef.current.update(keysRef.current);
          
          const dist = Math.hypot(engineRef.current.player.x - oldX, engineRef.current.player.y - oldY);
          distRef.current += dist;
          if (distRef.current > TILE_SIZE * 2) {
            onPasso();
            distRef.current = 0;
          }
          
          ctx.fillStyle = BG;
          ctx.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);
          
          for (let r = 0; r < MAP_ROWS; r++) {
            for (let c = 0; c < MAP_COLS; c++) {
              if (engineRef.current.map[r][c] === 1) {
                ctx.fillStyle = '#2d5a27';
                ctx.fillRect(c * TILE_SIZE, r * TILE_SIZE, TILE_SIZE, TILE_SIZE);
              }
            }
          }
          
          ctx.font = '24px Arial';
          ctx.textAlign = 'center';
          ctx.fillText('👤', engineRef.current.player.x, engineRef.current.player.y + 8);
          
          engineRef.current.enemies.forEach(e => {
            ctx.fillText(e.emoji || '👾', e.x, e.y + 8);
          });
        }
      }
      animationFrameId = requestAnimationFrame(render);
    };
    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      if (Platform.OS === 'web') {
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('keyup', handleKeyUp);
      }
    };
  }, [onPasso]);

  return (
    <View style={{ flex: 1, position: 'relative', width: '100%', height: '100%' }}>
        <canvas id="gameCanvas" ref={canvasRef} width="640" height="480" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        
        {/* Omnidirectional Joystick */}
        <View style={[styles.joystickContainer, orizzontale && styles.joystickOrizzontale]} {...panResponder.panHandlers}>
            <View style={styles.joystickBase}>
                <Animated.View style={[styles.joystickKnob, knobAnim.getLayout()]} />
            </View>
        </View>
    </View>
  );
}

const styles = StyleSheet.create({
    joystickContainer: {
        position: 'absolute',
        bottom: 50,
        alignSelf: 'center',
        zIndex: 100,
    },
    joystickOrizzontale: { alignSelf: 'auto', left: 16, bottom: 14 },
    joystickBase: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: 'rgba(0,0,0,0.5)',
        borderWidth: 2,
        borderColor: GOLD,
        justifyContent: 'center',
        alignItems: 'center',
    },
    joystickKnob: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: GOLD,
        position: 'absolute',
    }
});
