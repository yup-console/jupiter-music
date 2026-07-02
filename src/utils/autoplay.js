module.exports = {
    VibesAutoplay: async function(client, player) {
        const MAX_HISTORY = 15;
        const ARTIST_COOLDOWN = 3;
        
        const track = player.data.get("autoplaySystem");
        if (!track) return;
        
        let history = player.data.get("playHistory") || [];
        let artistCooldown = player.data.get("artistCooldown") || {};
        
        const searchQueries = [];
        
        if (track.uri && track.uri.includes('youtube')) {
            searchQueries.push(`https://www.youtube.com/watch?v=${track.identifier}&list=RD${track.identifier}`);
        }
        
        if (track.source === 'spotify') {
            searchQueries.push(`sprec:seed_tracks=${track.identifier}`);
        }

        searchQueries.push(
            `ytmsearch:${track.author}`,
            `ytsearch:${track.author} music`,
            `ytsearch:${track.author} ${track.title} related`
        );
        
        for (const query of searchQueries) {
            try {
                let res = await player.search(query, {
                    engine: "youtube",
                    requester: track.requester,
                });
                
                if (res && res.tracks.length > 0) {
                    const filteredTracks = res.tracks.filter(t => {
                        const currentTitle = track.title.toLowerCase();
                        const currentAuthor = track.author.toLowerCase();
                        const testTitle = t.title.toLowerCase();
                        const testAuthor = t.author.toLowerCase();
                        
                        const isInHistory = history.some(h => 
                            h.title.toLowerCase() === testTitle && 
                            h.author.toLowerCase() === testAuthor
                        );
                        
                        return (
                            testTitle !== currentTitle &&
                            !testTitle.includes('live') &&
                            !testTitle.includes('cover') &&
                            !testTitle.includes('reaction') &&
                            !testTitle.includes(currentTitle) &&
                            !(testAuthor === currentAuthor && 
                              testTitle.includes(currentTitle.split(' ')[0])) &&
                            !isInHistory &&
                            (!t.length || t.length < 600000)
                        );
                    });
                    
                    if (filteredTracks.length > 0) {
                        const randomIndex = Math.floor(Math.random() * Math.min(filteredTracks.length, 5));
                        const selectedTrack = filteredTracks[randomIndex];
                        
                        player.queue.add(selectedTrack);
                        
                        player.data.set("autoplaySystem", {
                            title: selectedTrack.title,
                            author: selectedTrack.author,
                            requester: track.requester
                        });

                        // Update history
                        history.unshift({
                            title: selectedTrack.title,
                            author: selectedTrack.author
                        });
                        if (history.length > MAX_HISTORY) history.pop();
                        player.data.set("playHistory", history);

                        // Update artist cooldown
                        Object.keys(artistCooldown).forEach(artist => {
                            artistCooldown[artist] += 1;
                        });
                        artistCooldown[selectedTrack.author] = 0;
                        player.data.set("artistCooldown", artistCooldown);
                        
                        if (!player.playing && !player.paused) {
                            player.play();
                        }
                        
                        // Removed autoplay added console log
                        return;
                    }
                }
            } catch (error) {
                console.error(`Search failed for query: ${query}`, error);
                continue;
            }
        }
        
        // Removed autoplay no suitable tracks console log
    }
}