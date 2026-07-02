const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');
const path = require('path');

class MusicCard {
	constructor() {
		this.registerFonts();
	}

	registerFonts() {
		try {
			const fontPaths = [
				{ path: path.join(process.cwd(), 'src', 'assets', 'fonts'), context: 'assets' },
				{ path: path.join(process.cwd(), 'src', 'fonts'), context: 'src' },
				{ path: path.join(process.cwd(), 'fonts'), context: 'root' },
			];

			let fontsRegistered = false;

			for (const fontPath of fontPaths) {
				try {
					GlobalFonts.registerFromPath(
						path.join(fontPath.path, 'Inter-Bold.ttf'),
						'Inter Bold',
					);
					GlobalFonts.registerFromPath(
						path.join(fontPath.path, 'Inter-SemiBold.ttf'),
						'Inter SemiBold',
					);
					GlobalFonts.registerFromPath(
						path.join(fontPath.path, 'Inter-Medium.ttf'),
						'Inter Medium',
					);
					GlobalFonts.registerFromPath(
						path.join(fontPath.path, 'Inter-Regular.ttf'),
						'Inter',
					);

					console.log(`[MusicCard] Fonts registered from: ${fontPath.path}`);
					fontsRegistered = true;
					break;
				} catch (e) {
					continue;
				}
			}

			if (!fontsRegistered) {
				console.warn('[MusicCard] Using system default fonts');
			}
		} catch (e) {
			console.error('[MusicCard] Font error:', e);
		}
	}

	getPlatform(track) {
		const uri = track?.uri || track?.info?.uri || '';
		const title = track?.title || track?.info?.title || '';
		
		if (uri.includes('spotify') || title.includes('Spotify')) return 'Spotify';
		if (uri.includes('apple.com') || uri.includes('music.apple')) return 'Apple Music';
		if (uri.includes('soundcloud')) return 'SoundCloud';
		if (uri.includes('youtube') || uri.includes('youtu.be')) return 'YouTube';
		
		return 'YouTube';
	}

	getArtworkUrl(track) {
		if (!track) return null;
		
		// Try multiple possible locations for artwork
		if (track.info?.artworkUrl) return track.info.artworkUrl;
		if (track.pluginInfo?.artworkUrl) return track.pluginInfo.artworkUrl;
		if (track.thumbnail) return track.thumbnail;
		if (track.image) return track.image;
		if (track.artwork) return track.artwork;
		
		// YouTube thumbnail from video ID
		const uri = track.uri || track.info?.uri || '';
		if (uri.includes('youtube.com/watch?v=')) {
			const videoId = uri.split('v=')[1]?.split('&')[0];
			if (videoId) return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
		}
		if (uri.includes('youtu.be/')) {
			const videoId = uri.split('youtu.be/')[1]?.split('?')[0];
			if (videoId) return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
		}
		
		return null;
	}

	// Get duration from multiple possible locations
	getDuration(track) {
		if (!track) return 0;
		
		// Try all possible duration locations
		if (track.info?.duration) return track.info.duration;
		if (track.duration) return track.duration;
		if (track.length) return track.length;
		
		return 0;
	}

	formatDuration(ms) {
		if (!ms || ms <= 0) return '0m 0s';
		
		const seconds = Math.floor(ms / 1000);
		const minutes = Math.floor(seconds / 60);
		const hours = Math.floor(minutes / 60);
		const remainingSeconds = seconds % 60;
		const remainingMinutes = minutes % 60;
		
		if (hours > 0) {
			return `${hours}h ${remainingMinutes}m ${remainingSeconds}s`;
		} else if (minutes > 0) {
			return `${minutes}m ${remainingSeconds}s`;
		} else {
			return `${seconds}s`;
		}
	}

	async drawArtwork(ctx, track, x, y, size) {
		ctx.save();

		try {
			const artworkUrl = this.getArtworkUrl(track);
			
			if (artworkUrl) {
				const artwork = await loadImage(artworkUrl);

				ctx.shadowColor = 'rgba(140, 180, 220, 0.3)';
				ctx.shadowBlur = 20;
				ctx.fillStyle = 'rgba(100, 140, 180, 0.1)';
				ctx.beginPath();
				ctx.roundRect(x, y, size, size, 18);
				ctx.fill();

				ctx.beginPath();
				ctx.roundRect(x, y, size, size, 18);
				ctx.clip();
				ctx.drawImage(artwork, x, y, size, size);

				const frostOverlay = ctx.createRadialGradient(
					x + size * 0.5,
					y + size * 0.5,
					0,
					x + size * 0.5,
					y + size * 0.5,
					size * 0.7,
				);
				frostOverlay.addColorStop(0, 'rgba(220, 230, 250, 0)');
				frostOverlay.addColorStop(0.7, 'rgba(180, 200, 220, 0.05)');
				frostOverlay.addColorStop(1, 'rgba(140, 180, 220, 0.1)');
				ctx.fillStyle = frostOverlay;
				ctx.fillRect(x, y, size, size);
			} else {
				const gradient = ctx.createLinearGradient(x, y, x + size, y + size);
				gradient.addColorStop(0, '#2a1a3a');
				gradient.addColorStop(1, '#1a1a2e');
				ctx.fillStyle = gradient;
				ctx.beginPath();
				ctx.roundRect(x, y, size, size, 18);
				ctx.fill();
			}
		} catch (e) {
			console.error('Artwork load error:', e);
			const gradient = ctx.createLinearGradient(x, y, x + size, y + size);
			gradient.addColorStop(0, '#2a1a3a');
			gradient.addColorStop(1, '#1a1a2e');
			ctx.fillStyle = gradient;
			ctx.beginPath();
			ctx.roundRect(x, y, size, size, 18);
			ctx.fill();
		}
		ctx.restore();

		ctx.save();
		ctx.strokeStyle = 'rgba(180, 200, 220, 0.4)';
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.roundRect(x - 1, y - 1, size + 2, size + 2, 19);
		ctx.stroke();
		ctx.restore();
	}

	truncateText(ctx, text, maxWidth, font, ellipsis = '...') {
		ctx.font = font;
		if (ctx.measureText(text).width <= maxWidth) {
			return text;
		}

		let truncated = text;
		while (
			ctx.measureText(truncated + ellipsis).width > maxWidth &&
			truncated.length > 0
		) {
			truncated = truncated.slice(0, -1);
		}
		return truncated + ellipsis;
	}

	async generateNowPlayingCard(options) {
		const { track, position = 0 } = options;
		
		const width = 780;
		const height = 260;
		const margin = 30;
		const artworkSize = 180;

		const canvas = createCanvas(width, height);
		const ctx = canvas.getContext('2d');

		const artworkX = margin;
		const artworkY = margin;
		const infoX = artworkX + artworkSize + 30;
		const contentWidth = width - infoX - margin;

		// Background
		try {
			const artworkUrl = this.getArtworkUrl(track);
			if (artworkUrl) {
				const artwork = await loadImage(artworkUrl);
				const scale = 1.2;
				const scaledWidth = width * scale;
				const scaledHeight = height * scale;
				const offsetX = (width - scaledWidth) / 2;
				const offsetY = (height - scaledHeight) / 2;

				ctx.save();
				ctx.filter = 'blur(10px)';
				ctx.drawImage(artwork, offsetX, offsetY, scaledWidth, scaledHeight);
				ctx.restore();

				ctx.save();
				ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
				ctx.fillRect(0, 0, width, height);
				ctx.restore();
			} else {
				const bgGradient = ctx.createRadialGradient(
					width * 0.5,
					height * 0.5,
					0,
					width * 0.5,
					height * 0.5,
					width * 0.7,
				);
				bgGradient.addColorStop(0, '#1a1f35');
				bgGradient.addColorStop(0.4, '#161b2e');
				bgGradient.addColorStop(0.7, '#141825');
				bgGradient.addColorStop(1, '#0f1320');
				ctx.fillStyle = bgGradient;
				ctx.fillRect(0, 0, width, height);
			}
		} catch (e) {
			const bgGradient = ctx.createRadialGradient(
				width * 0.5,
				height * 0.5,
				0,
				width * 0.5,
				height * 0.5,
				width * 0.7,
			);
			bgGradient.addColorStop(0, '#1a1f35');
			bgGradient.addColorStop(0.4, '#161b2e');
			bgGradient.addColorStop(0.7, '#141825');
			bgGradient.addColorStop(1, '#0f1320');
			ctx.fillStyle = bgGradient;
			ctx.fillRect(0, 0, width, height);
		}

		await this.drawArtwork(ctx, track, artworkX, artworkY, artworkSize);

		let currentY = artworkY + 15;

		const platform = this.getPlatform(track);
		ctx.save();
		ctx.font = '18px "Inter Medium"';
		ctx.textAlign = 'left';
		ctx.textBaseline = 'top';
		ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
		ctx.shadowBlur = 12;
		ctx.fillStyle = '#a0b0c0';
		ctx.fillText(`Playing from ${platform}`, infoX, currentY);
		ctx.restore();

		currentY += 30;

		const title = track?.info?.title || track?.title || 'Unknown Title';
		const displayTitle = this.truncateText(
			ctx,
			title,
			contentWidth - 20,
			'38px "Inter Bold"',
		);

		ctx.save();
		ctx.font = '38px "Inter Bold"';
		ctx.textAlign = 'left';
		ctx.textBaseline = 'top';
		
		ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
		ctx.shadowBlur = 20;
		
		ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
		ctx.fillText(displayTitle, infoX + 2, currentY + 2);
		
		ctx.fillStyle = '#ffffff';
		ctx.shadowColor = 'rgba(255, 255, 255, 0.3)';
		ctx.fillText(displayTitle, infoX, currentY);
		ctx.restore();

		currentY += 52;

		const artist = track?.info?.author || track?.author || 'Unknown Artist';
		const displayArtist = this.truncateText(
			ctx,
			artist,
			contentWidth - 20,
			'26px "Inter Medium"',
		);

		ctx.save();
		ctx.font = '26px "Inter Medium"';
		ctx.textAlign = 'left';
		ctx.textBaseline = 'top';
		ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
		ctx.shadowBlur = 12;
		ctx.fillStyle = '#e0e8f0';
		ctx.fillText(displayArtist, infoX, currentY);
		ctx.restore();

		currentY += 42;

		// FIXED: Get duration correctly
		const totalDuration = this.getDuration(track);
		const formattedDuration = this.formatDuration(totalDuration);

		ctx.save();
		ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
		ctx.shadowBlur = 10;
		ctx.fillStyle = '#a0b0c0';
		ctx.font = '18px "Inter Medium"';
		ctx.textAlign = 'left';
		ctx.textBaseline = 'top';
		ctx.fillText(`Duration : ${formattedDuration}`, infoX, currentY);
		ctx.restore();

		const bottomY = height - 35;

		ctx.save();
		ctx.textAlign = 'right';
		ctx.textBaseline = 'middle';
		ctx.shadowColor = 'rgba(180, 200, 220, 0.5)';
		ctx.shadowBlur = 10;
		ctx.fillStyle = '#e0e8f0';
		ctx.font = '16px "Inter SemiBold"';
		ctx.fillText('Jupiter', width - margin - 10, bottomY);
		ctx.restore();

		return canvas.toBuffer('image/png');
	}
}

module.exports = { MusicCard };