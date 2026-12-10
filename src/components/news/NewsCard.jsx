import { useState } from "react";

import { getTopicColor } from "./topic-color.js";

export function NewsCard({ article, topic, locale, label }) {
    const [failedImage, setFailedImage] = useState("");
    const showImage = article.imageUrl && failedImage !== article.imageUrl;
    const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(article.publishedAt));
    const color = getTopicColor(topic);

    return (
        <article className="news__card news__story">
            <div className="news__media" style={{ "--news-topic-color": color }}>
                {showImage && <img src={article.imageUrl} alt="" loading="lazy" decoding="async"
                    referrerPolicy="no-referrer" onError={() => setFailedImage(article.imageUrl)} />}
            </div>
            <div className="news__story-body">
                <div className="news__card-top">
                    <span className="news__card-tag" style={{ color }}>{topic}</span>
                    <time className="news__card-date" dateTime={article.publishedAt}>{date}</time>
                </div>
                <h3 className="news__card-title" translate="no">{article.title}</h3>
                <div className="news__story-credit">
                    <span translate="no">{article.source}</span>
                    {article.provider !== article.source && <small translate="no">{article.provider}</small>}
                </div>
                {article.excerpt && article.excerpt.split("\n\n").slice(0, 2).map((paragraph, index) => (
                    <p className="news__card-excerpt" key={index} translate="no">{paragraph}</p>
                ))}
                <a className="news__read" href={article.originalUrl} target="_blank" rel="noopener noreferrer">{label}</a>
            </div>
        </article>
    );
}
