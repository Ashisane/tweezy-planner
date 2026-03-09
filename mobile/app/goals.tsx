import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl,
    Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { unifiedService, Goal } from '../src/lib/unifiedClient';

export default function GoalsScreen() {
    const [goals, setGoals] = useState<Goal[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    useEffect(() => {
        loadGoals();
    }, []);

    const loadGoals = async () => {
        try {
            setLoading(true);
            const goalsData = await unifiedService.getActiveGoals('demo_user');
            setGoals(goalsData);
        } catch (error) {
            console.error('Error loading goals:', error);
            Alert.alert('Error', 'Failed to load goals');
        } finally {
            setLoading(false);
        }
    };

    const handleRefresh = async () => {
        setRefreshing(true);
        await loadGoals();
        setRefreshing(false);
    };

    const renderGoal = ({ item }: { item: Goal }) => (
        <TouchableOpacity
            style={styles.goalCard}
            activeOpacity={0.7}
        >
            <View style={styles.iconContainer}>
                <MaterialIcons name="flag" size={24} color="#2D3436" />
            </View>
            <View style={styles.goalContent}>
                <Text style={styles.goalTitle}>{item.title}</Text>
                {item.description && (
                    <Text style={styles.goalDescription}>{item.description}</Text>
                )}
                {item.target_date && (
                    <View style={styles.metaRow}>
                        <MaterialIcons name="event" size={14} color="#999" />
                        <Text style={styles.metaText}>
                            Target: {new Date(item.target_date).toLocaleDateString()}
                        </Text>
                    </View>
                )}
            </View>
            <MaterialIcons name="chevron-right" size={24} color="#CCC" />
        </TouchableOpacity>
    );

    const renderEmptyState = () => (
        <View style={styles.emptyState}>
            <MaterialIcons name="flag-outline" size={64} color="#CCC" />
            <Text style={styles.emptyText}>No active goals</Text>
            <Text style={styles.emptySubtext}>Create a goal from the chat screen</Text>
            <TouchableOpacity
                style={styles.ctaButton}
                onPress={() => router.push('/')}
            >
                <Text style={styles.ctaText}>Start Chatting</Text>
            </TouchableOpacity>
        </View>
    );

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()}>
                    <MaterialIcons name="arrow-back" size={24} color="#333" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>My Goals</Text>
                <View style={{ width: 24 }} />
            </View>

            {/* Goals List */}
            {loading ? (
                <View style={styles.loader}>
                    <ActivityIndicator size="large" color="#2D3436" />
                </View>
            ) : (
                <FlatList
                    data={goals}
                    renderItem={renderGoal}
                    keyExtractor={item => item.id}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={renderEmptyState}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
                    }
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFF',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#EEE',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#333',
    },
    listContent: {
        padding: 20,
        flexGrow: 1,
    },
    goalCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFF',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#EEE',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },
    iconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#F5F5F5',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    goalContent: {
        flex: 1,
    },
    goalTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
        marginBottom: 4,
    },
    goalDescription: {
        fontSize: 14,
        color: '#666',
        marginBottom: 8,
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    metaText: {
        fontSize: 12,
        color: '#999',
    },
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 60,
    },
    emptyText: {
        fontSize: 18,
        fontWeight: '600',
        color: '#666',
        marginTop: 16,
    },
    emptySubtext: {
        fontSize: 14,
        color: '#999',
        marginTop: 8,
        marginBottom: 24,
    },
    ctaButton: {
        backgroundColor: '#2D3436',
        paddingHorizontal: 24,
        paddingVertical: 12,
        borderRadius: 24,
    },
    ctaText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: '600',
    },
    loader: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
});
