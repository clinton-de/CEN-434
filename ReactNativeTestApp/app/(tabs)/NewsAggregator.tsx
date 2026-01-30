import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Linking,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

interface NewsItem {
  title: string;
  description: string | null;
  url: string;
  urlToImage?: string | null;
  publishedAt: string;
  source: {
    name: string;
  };
}

// Add your NewsAPI.org API key here (or load from env/config)
const NEWS_API_KEY = '8fc42e96a0c5495c9c202c93e563ecb2';

const NewsAggregator = () => {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  const fetchNews = useCallback(async (search?: string) => {
    setError(null);
    if (!NEWS_API_KEY || NEWS_API_KEY === 'YOUR_NEWSAPI_KEY_HERE') {
      setError('Missing API key. Please set NEWS_API_KEY inside this file.');
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      const url = search
        ? `https://newsapi.org/v2/everything?q=${encodeURIComponent(search)}&language=en&pageSize=50&apiKey=${NEWS_API_KEY}`
        : `https://newsapi.org/v2/top-headlines?country=us&pageSize=50&apiKey=${NEWS_API_KEY}`;

      console.debug('Fetching NewsAPI URL:', url);
      const response = await fetch(url);
      console.debug('NewsAPI HTTP status:', response.status);

      const data = await response.json();
      console.debug('NewsAPI response body:', data);

      if (!response.ok) {
        const message = data?.message || `HTTP ${response.status}`;
        setError(`News API error: ${message}`);
        console.error('News API non-OK response:', response.status, data);
        return;
      }

      if (data.status === 'ok' && Array.isArray(data.articles)) {
        setNews(data.articles);
      } else {
        const message = data.message || 'Unknown error from news API';
        setError(message);
        console.error('News API error:', data);
      }
    } catch (err) {
      console.error('Error fetching news:', err);
      setError('Network error while fetching news');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchNews();
  }, [fetchNews]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchNews(query || undefined);
  }, [fetchNews, query]);

  const onSearch = () => {
    setLoading(true);
    fetchNews(query || undefined);
  };

  const openArticle = async (url: string) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        Linking.openURL(url);
      } else {
        console.warn("Can't open URL:", url);
      }
    } catch (err) {
      console.error('Linking error:', err);
    }
  };

  const renderNewsItem = ({ item }: { item: NewsItem }) => (
    <TouchableOpacity style={styles.newsItem} onPress={() => openArticle(item.url)}>
      {item.urlToImage ? (
        <Image source={{ uri: item.urlToImage }} style={styles.thumbnail} />
      ) : null}
      <View style={styles.newsText}>
        <Text style={styles.newsTitle}>{item.title}</Text>
        {item.description ? <Text style={styles.newsDescription}>{item.description}</Text> : null}
        <Text style={styles.newsSource}>{item.source.name} - {new Date(item.publishedAt).toLocaleDateString()}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>News Aggregator</Text>

      <View style={styles.searchRow}>
        <TextInput
          placeholder="Search news..."
          value={query}
          onChangeText={setQuery}
          style={styles.searchInput}
          onSubmitEditing={onSearch}
          returnKeyType="search"
        />
        <TouchableOpacity style={styles.searchButton} onPress={onSearch}>
          <Text style={styles.searchButtonText}>Go</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#1a4d2e" />
      ) : error ? (
        <View style={styles.messageBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : news.length === 0 ? (
        <View style={styles.messageBox}>
          <Text style={styles.messageText}>No articles found.</Text>
        </View>
      ) : (
        <FlatList
          data={news}
          keyExtractor={(item) => item.url}
          renderItem={renderNewsItem}
          showsVerticalScrollIndicator={false}
          refreshing={refreshing}
          onRefresh={onRefresh}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    marginHorizontal: 20,
    backgroundColor: '#fff',
    borderRadius: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
    color: '#1a4d2e',
  },
  searchRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 40,
  },
  searchButton: {
    marginLeft: 8,
    backgroundColor: '#1a4d2e',
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: 8,
  },
  searchButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  newsItem: {
    flexDirection: 'row',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    marginBottom: 8,
  },
  thumbnail: {
    width: 100,
    height: 70,
    borderRadius: 8,
    marginRight: 12,
    backgroundColor: '#ddd',
  },
  newsText: {
    flex: 1,
  },
  newsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 6,
    color: '#333',
  },
  newsDescription: {
    fontSize: 13,
    color: '#666',
    marginBottom: 6,
  },
  newsSource: {
    fontSize: 11,
    color: '#999',
    fontStyle: 'italic',
  },
  messageBox: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageText: {
    color: '#555',
  },
  errorText: {
    color: 'red',
  },
});

export default NewsAggregator;