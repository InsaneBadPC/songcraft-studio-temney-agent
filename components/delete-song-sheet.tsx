import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { IconButton, PrimaryButton } from "@/components/studio-ui";
import { useColors } from "@/hooks/use-colors";
import { Radius, Type } from "@/lib/design-tokens";

export type DeleteSongMode = "library" | "complete";

const CONFIRM_DELAY_MS = 3000;

export function DeleteSongSheet({ visible, onClose, onConfirm }: { visible: boolean; onClose: () => void; onConfirm: (mode: DeleteSongMode) => Promise<void> }) {
  const colors = useColors();
  const [mode, setMode] = useState<DeleteSongMode | null>(null);
  const [seconds, setSeconds] = useState(3);
  const [canConfirm, setCanConfirm] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setMode(null);
    setSeconds(3);
    setCanConfirm(false);
  }, [visible]);

  useEffect(() => {
    if (!mode) return;
    setSeconds(3);
    setCanConfirm(false);
    const startedAt = Date.now();
    const tick = setInterval(() => {
      setSeconds(Math.max(0, Math.ceil((CONFIRM_DELAY_MS - (Date.now() - startedAt)) / 1000)));
    }, 100);
    const timer = setTimeout(() => {
      setSeconds(0);
      setCanConfirm(true);
      clearInterval(tick);
    }, CONFIRM_DELAY_MS);
    return () => {
      clearInterval(tick);
      clearTimeout(timer);
    };
  }, [mode]);

  const confirm = async () => {
    if (!mode || !canConfirm) return;
    await onConfirm(mode);
  };

  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}><View style={styles.modalShade}><View style={[styles.sheet, { backgroundColor: colors.background }]}>
    <View style={[styles.handle, { backgroundColor: colors.border }]} />
    <View style={styles.sheetTop}>
      <View><Text style={[styles.sheetTitle, { color: colors.foreground }]}>Smazat skladbu</Text><Text style={[styles.sheetSubtitle, { color: colors.muted }]}>Vyber způsob a potvrďte ho.</Text></View>
      <IconButton icon="close" label="Zrušit" onPress={onClose} />
    </View>
    <View style={styles.sheetContent}>
      {mode === null ? <>
        <Pressable onPress={() => setMode("library")} style={({ pressed }) => [styles.choice, { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}><MaterialIcons name="visibility-off" size={21} color={colors.primary} /><View style={styles.choiceCopy}><Text style={[Type.heading, { color: colors.foreground }]}>Jen z knihovny</Text><Text style={[Type.caption, { color: colors.muted }]}>Položka zmizí ze seznamu, data zůstanou uložená.</Text></View></Pressable>
        <Pressable onPress={() => setMode("complete")} style={({ pressed }) => [styles.choice, { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}><MaterialIcons name="delete-forever" size={21} color={colors.error} /><View style={styles.choiceCopy}><Text style={[Type.heading, { color: colors.foreground }]}>Komplet</Text><Text style={[Type.caption, { color: colors.muted }]}>Smaže skladbu, navázaná data i soubory v cloudu.</Text></View></Pressable>
        <Pressable onPress={onClose} style={({ pressed }) => [styles.cancel, { borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}><Text style={[Type.label, { color: colors.foreground }]}>Zrušit</Text></Pressable>
      </> : <>
        <Text style={[styles.countdown, { color: colors.foreground }]}>Potvrďte za {seconds} s</Text>
        <Text style={[Type.label, { color: colors.muted }]}>{mode === "library" ? "Skladba se skryje z Knihovny. Žádná data se neodstraní." : "Skladba a její soubory se trvale odstraní. Tento krok nejde vrátit."}</Text>
        <PrimaryButton label="Potvrdit" icon="delete" onPress={() => void confirm()} disabled={!canConfirm} />
        <Pressable onPress={onClose} style={({ pressed }) => [styles.cancel, { borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}><Text style={[Type.label, { color: colors.foreground }]}>Zrušit</Text></Pressable>
      </>}
    </View>
  </View></View></Modal>;
}

const styles = StyleSheet.create({
  modalShade: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.58)" },
  sheet: { maxHeight: "92%", borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl, paddingTop: 9 },
  handle: { height: 4, width: 40, borderRadius: 3, alignSelf: "center", marginBottom: 12 },
  sheetTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingBottom: 12 },
  sheetTitle: { fontSize: Type.title.fontSize, lineHeight: Type.title.lineHeight, fontWeight: "900" },
  sheetSubtitle: { ...Type.caption, marginTop: 2 },
  sheetContent: { paddingHorizontal: 20, paddingBottom: 34, gap: 12 },
  choice: { borderWidth: 1, borderRadius: Radius.md, padding: 14, flexDirection: "row", alignItems: "center", gap: 12 },
  choiceCopy: { flex: 1, gap: 3 },
  countdown: { fontSize: Type.heading.fontSize, lineHeight: Type.heading.lineHeight, fontWeight: "900" },
  cancel: { minHeight: 44, borderWidth: 1, borderRadius: Radius.sm, alignItems: "center", justifyContent: "center" },
});
