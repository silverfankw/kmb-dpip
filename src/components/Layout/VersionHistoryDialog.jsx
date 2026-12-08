import { Button, Dialog, Flex, ScrollArea, Separator, Text } from '@radix-ui/themes'
import { Star } from 'lucide-react'
import { useSelector } from 'react-redux'

import { getVersionHistoryDialogConfig } from '../sharedComponentConfig'
import { versionHistory as defaultVersionHistory } from '@utils/common/versionHistory'

const isBigVersion = (ver) => /^(\d+)\.(0|1)$/.test(ver)

export const VersionHistoryDialog = ({ open, onConfirm, versionHistory = defaultVersionHistory }) => {
    const language = useSelector(state => state.userPreference.language)
    const config = getVersionHistoryDialogConfig(language)

    return (
        <Dialog.Root
            open={open}
            onOpenChange={nextOpen => {
                if (!nextOpen) onConfirm?.()
            }}
        >
            <Dialog.Content maxWidth="640px" aria-describedby={undefined}>
                <Dialog.Title size="5">{config.title}</Dialog.Title>
                <Separator size="4" my="3" />
                <ScrollArea type="auto" scrollbars="vertical" style={{ maxHeight: '55vh' }}>
                    {versionHistory.length > 0 ? (
                        <Flex direction="column" gap="3" pr="3">
                            {versionHistory.map((entry, index) => {
                                const primaryText = `v${entry.version} · ${entry.date}`
                                return (
                                    <div key={`${entry.version}-${index}`}>
                                        <Flex direction="column" gap="1">
                                            <Flex align="center" gap="2">
                                                {isBigVersion(entry.version) && (
                                                    <Star size={16} fill="#FFD54F" color="#FFD54F" aria-hidden="true" />
                                                )}
                                                <Text size="2" weight="bold">{primaryText}</Text>
                                            </Flex>
                                            <Text size="2" color="gray">{entry.notes}</Text>
                                        </Flex>
                                        {index < versionHistory.length - 1 && <Separator size="4" mt="3" />}
                                    </div>
                                )
                            })}
                        </Flex>
                    ) : (
                        <Text size="2" color="gray">
                            {config.empty}
                        </Text>
                    )}
                </ScrollArea>
                <Separator size="4" my="3" />
                <Flex justify="end">
                    <Dialog.Close>
                        <Button type="button" color="red" variant="soft" onClick={onConfirm}>
                            {config.cancel}
                        </Button>
                    </Dialog.Close>
                </Flex>
            </Dialog.Content>
        </Dialog.Root>
    )
}

export default VersionHistoryDialog
