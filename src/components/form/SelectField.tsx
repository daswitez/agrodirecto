import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Controller } from 'react-hook-form';
import { colors } from '../../theme';
import { sx, sy } from '../../utils/scale';
import type { SelectOption } from '../../data/profileOptions';

export default function SelectField({
  control,
  name,
  label,
  options,
  placeholder = 'Seleccioná una opción',
  disabled = false,
  error,
  required = false,
}: {
  control: any;
  name: string;
  label: string;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  error?: string;
  required?: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, value } }) => {
        const selected = options.find((option) => option.value === value);

        return (
          <View style={styles.fieldWrap}>
            <Text style={styles.label}>{label}{required ? ' *' : ''}</Text>
            <Pressable
              style={[styles.trigger, error && styles.triggerError, disabled && styles.triggerDisabled]}
              onPress={() => {
                if (!disabled) setOpen(true);
              }}
            >
              <Text style={[styles.triggerText, !selected && styles.placeholder]}>
                {selected?.label ?? placeholder}
              </Text>
              <Text style={styles.chevron}>▾</Text>
            </Pressable>
            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
              <Pressable style={styles.overlay} onPress={() => setOpen(false)}>
                <Pressable style={styles.sheet} onPress={(event) => event.stopPropagation()}>
                  <Text style={styles.sheetTitle}>{label}</Text>
                  <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.optionList}>
                    {options.map((option) => {
                      const isSelected = option.value === value;
                      return (
                        <Pressable
                          key={option.value}
                          style={[styles.option, isSelected && styles.optionSelected]}
                          onPress={() => {
                            onChange(option.value);
                            setOpen(false);
                          }}
                        >
                          <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                            {option.label}
                          </Text>
                          {isSelected ? <Text style={styles.optionCheck}>✓</Text> : null}
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </Pressable>
              </Pressable>
            </Modal>
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  fieldWrap: {
    marginBottom: sy(14),
  },
  label: {
    fontSize: sx(13),
    fontWeight: '700',
    color: colors.textDark,
    marginBottom: sy(8),
  },
  trigger: {
    minHeight: sy(48),
    backgroundColor: colors.bgCard,
    borderWidth: 1,
    borderColor: colors.borderInput,
    borderRadius: 14,
    paddingHorizontal: sx(14),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: sx(12),
  },
  triggerDisabled: {
    opacity: 0.7,
  },
  triggerError: {
    borderColor: colors.error,
  },
  triggerText: {
    flex: 1,
    fontSize: sx(14),
    color: colors.textDark,
  },
  placeholder: {
    color: colors.textPlaceholder,
  },
  chevron: {
    fontSize: sx(16),
    color: colors.textMuted,
  },
  errorText: {
    marginTop: sy(6),
    fontSize: sx(12),
    color: colors.error,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
    justifyContent: 'center',
    padding: sx(20),
  },
  sheet: {
    backgroundColor: colors.bgCard,
    borderRadius: 20,
    maxHeight: '72%',
    padding: sx(18),
  },
  sheetTitle: {
    fontSize: sx(17),
    fontWeight: '700',
    color: colors.textDark,
    marginBottom: sy(12),
  },
  optionList: {
    gap: sy(8),
  },
  option: {
    borderWidth: 1,
    borderColor: colors.borderInput,
    borderRadius: 14,
    paddingHorizontal: sx(14),
    paddingVertical: sy(14),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: sx(12),
  },
  optionSelected: {
    backgroundColor: colors.olive,
    borderColor: colors.olive,
  },
  optionText: {
    flex: 1,
    fontSize: sx(14),
    color: colors.textDark,
  },
  optionTextSelected: {
    color: colors.textOnDark,
    fontWeight: '700',
  },
  optionCheck: {
    fontSize: sx(15),
    fontWeight: '700',
    color: colors.textOnDark,
  },
});
