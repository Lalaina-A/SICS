import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import passport from 'passport';
import prisma from '../prisma';
import { Role, Status } from '@prisma/client';

// Username normalization helpers

const USERNAME_REGEX = /^[a-z0-9]{3,30}$/;

function normalizeOAuthUsername(rawValue: string): string
{
	const normalized = rawValue.toLowerCase().replace(/[^a-z0-9]/g, '');

	if (!normalized)
		return 'user';

	if (normalized.length >= 3)
		return normalized.slice(0, 30);

	return `${normalized}user`.slice(0, 30);
}

async function generateUniqueUsername(baseRaw: string, excludeUserId?: string): Promise<string>
{
	const baseUsername = normalizeOAuthUsername(baseRaw);
	let username = baseUsername;
	let counter = 1;

	while (true)
	{
		const existingUser = await prisma.user.findUnique({ where: { username } });

		if (!existingUser || existingUser.id === excludeUserId)
			return username;

		const suffix = `${counter}`;
		const prefixMaxLength = Math.max(3, 30 - suffix.length);
		username = `${baseUsername.slice(0, prefixMaxLength)}${suffix}`;
		counter++;
	}
}


// Serialize user ID for session management
passport.serializeUser((user: any, done) => {
	done(null, user.id);
});

// Deserialize user from session
passport.deserializeUser(async (id: string, done) => {
	try {
			const user = await prisma.user.findUnique({
			where: { id },
			select: { id: true, username: true, email: true, role: true },
		});
		done(null, user);
	}
	catch (error)
	{
		done(error);
	}
});

// Google OAuth Strategy (optional - only configure if credentials provided)
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)
{
	const backendUrl = process.env.BACKEND_URL || 'https://localhost:8443';
	const googleCallbackUrl = process.env.GOOGLE_CALLBACK_URL || `${backendUrl}/api/auth/oauth/google/callback`;

	passport.use(
		new GoogleStrategy(
		{
			clientID: process.env.GOOGLE_CLIENT_ID,
			clientSecret: process.env.GOOGLE_CLIENT_SECRET,
			callbackURL: googleCallbackUrl,
			state: true,
		},
		async (accessToken, refreshToken, profile, done) => {
		try {
			const email = profile.emails?.[0].value?.toLowerCase();
			if (!email) {
			return done(new Error('No email found from Google'));
			}

			// Check if OAuth account exists
			let oauthAccount = await prisma.oAuthAccount.findFirst({
				where: {
					provider: 'GOOGLE',
					provider_user_id: profile.id,
				},
				include: { user: true },
			});

			if (oauthAccount)
			{
				const oauthUser = oauthAccount.user;

				if (!USERNAME_REGEX.test(oauthUser.username))
				{
					const fixedUsername = await generateUniqueUsername(oauthUser.username || email.split('@')[0] || 'user', oauthUser.id);
					const updatedUser = await prisma.user.update({
					where: { id: oauthUser.id },
					data: { username: fixedUsername },
					});

					return done(null, updatedUser);
				}

				return done(null, oauthUser);
			}

			// Check if user exists by email (account linking)
			let user = await prisma.user.findUnique({
				where: { email },
			});

			if (user)
			{
				if (!USERNAME_REGEX.test(user.username))
				{
					const fixedUsername = await generateUniqueUsername(user.username || email.split('@')[0] || 'user', user.id);
					user = await prisma.user.update({
						where: { id: user.id },
						data: { username: fixedUsername },
					});
				}

				// Link OAuth account to existing user
				await prisma.oAuthAccount.create({
					data: {
						user_id: user.id,
						provider: 'GOOGLE',
						provider_user_id: profile.id,
					},
				});

				return done(null, user);
			}

			// Generate username from email or display name and normalize it
			const displayName = profile.displayName || email.split('@')[0] || 'user';
			const username = await generateUniqueUsername(displayName);

			// Create new user with OAuth account
			const newUser = await prisma.user.create({
			data: {
				email,
				username,
				password_hash: '',
				role: Role.USER,
				clearance_level: 1,  // Default clearance for new OAuth users
				is_active: true,
				status: Status.ONLINE,
				oauth_accounts: {
					create: {
						provider: 'GOOGLE',
						provider_user_id: profile.id,
					},
				},
			},
			include: { oauth_accounts: true },
			});

			return done(null, newUser);
		}
		catch (error)
		{
			return done(error as Error);
		}
		}
	)
	);
}

export default passport;