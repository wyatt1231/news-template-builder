import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface Article {
    id: string;
    rss_schema_id: string;
    title: string;
    summary: string;
    image: string;
    published_at: string;
    author: string;
    created_at: string;
}

export interface RssResponse {
    articles: Article[];
}

@Injectable({
    providedIn: 'root',
})
export class ParserService {
    constructor(private http: HttpClient) {}

    getRssArticles(uuid: string): Observable<RssResponse> {
        const url = `https://rss-parser-ai.onrender.com/api/feeds/articles/${uuid}`;
        const response = this.http.get<RssResponse>(url);
        return response;
    }

    // getRssArticles(rssUrl: string): Observable<RssResponse> {
    //     // const url = 'http://54.161.147.62:3000/api/feeds/parse';
    //     const url = 'https://rss-parser-ai.onrender.com/api/feeds/parse';
    //     const response = this.http.post<RssResponse>(url, {
    //         url: rssUrl,
    //     });
    //     return response;
    // }

    getRandomArticle(rssUrl: string): Observable<Article> {
        return new Observable<Article>((observer) => {
            this.getRssArticles(rssUrl).subscribe({
                next: (response) => {
                    if (response.articles && response.articles.length > 0) {
                        const randomIndex = Math.floor(Math.random() * response.articles.length);
                        observer.next(response.articles[randomIndex]);
                        observer.complete();
                    } else {
                        observer.error('No articles found');
                    }
                },
                error: (error) => {
                    observer.error(error);
                },
            });
        });
    }
}
