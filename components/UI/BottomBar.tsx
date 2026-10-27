import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, PixelRatio, Dimensions } from 'react-native';
import { P } from "@/src/theme";

const { width: W } = Dimensions.get("window");
const norm = (s: number) => Math.round(PixelRatio.roundToNearestPixel((s * W) / 375));

export function BottomBar({ npcTutti, setNpcSel, STORY_COLORS }: any) {
  return (
    <View style={styles.actionHub}>
      {/* Stories NPC */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.storiesScroll}
        contentContainerStyle={styles.storiesContent}
      >
        {npcTutti.length === 0
          ? <View style={styles.storiesEmptyWrap}><Text style={styles.storiesEmpty}>Nessun NPC in zona</Text></View>
          : npcTutti.map((npc: any, i: number) => {
            const colors = (STORY_COLORS && STORY_COLORS.length > 0) ? STORY_COLORS[i % STORY_COLORS.length] : ["#8B0000", "#C0392B"];
            const [c1, c2] = colors;
            return (
              <TouchableOpacity key={npc.id} style={styles.storyItem} onPress={() => setNpcSel(npc)} activeOpacity={0.75}>
                <View style={[styles.storyRingOuter, { borderColor: c1 }]}>
                  <View style={[styles.storyRingInner, { borderColor: c2 }]}>
                    <View style={[styles.storyCircle, { backgroundColor: c1 + "30" }]}>
                      <Text style={styles.storyEmoji}>{npc.emoji}</Text>
                    </View>
                  </View>
                </View>
                <Text style={styles.storyLabel} numberOfLines={1}>{npc.nome.split(" ")[0]}</Text>
              </TouchableOpacity>
            );
          })
        }
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  actionHub: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.8)', paddingVertical: norm(10) },
  storiesScroll: { paddingHorizontal: norm(10) },
  storiesContent: { gap: norm(10) },
  storiesEmptyWrap: { padding: norm(10) },
  storiesEmpty: { color: '#666' },
  storyItem: { alignItems: 'center', width: norm(60) },
  storyRingOuter: { width: norm(50), height: norm(50), borderRadius: norm(25), borderWidth: 2, padding: 2 },
  storyRingInner: { width: '100%', height: '100%', borderRadius: norm(22), borderWidth: 2, padding: 2 },
  storyCircle: { flex: 1, borderRadius: norm(18), justifyContent: 'center', alignItems: 'center' },
  storyEmoji: { fontSize: norm(20) },
  storyLabel: { fontSize: norm(10), color: '#fff', marginTop: norm(4) },
});
