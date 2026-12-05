-- Starter bottles so the first visitors don't find an empty shore.
-- They are marked source = 'system' and shown with a "from the app" label.
-- Safe to run again: INSERT OR IGNORE on fixed IDs.
INSERT OR IGNORE INTO bottles (id, message, mood, status, sender_device, sender_ip, moderation_flag, created_at, source) VALUES
('system-01', 'Welcome to the shore. Any bottle without this label comes from a real person, somewhere out there. Be gentle with what you find.', 'good', 'floating', 'system', NULL, 'clean', 1764892800000, 'system'),
('system-02', 'You don''t have to have it all figured out today. Just this hour. Just this breath.', 'neutral', 'floating', 'system', NULL, 'clean', 1764892800000, 'system'),
('system-03', 'Some days the tide only goes out. It always comes back in.', 'bad', 'floating', 'system', NULL, 'clean', 1764892800000, 'system'),
('system-04', 'Somewhere tonight, someone is reading this and feeling a little less alone. Maybe that someone is you.', 'neutral', 'floating', 'system', NULL, 'clean', 1764892800000, 'system'),
('system-05', 'Write down the thing you never say out loud. Cast it. Let the ocean carry it for a while.', 'neutral', 'floating', 'system', NULL, 'clean', 1764892800000, 'system'),
('system-06', 'Small wins count. You got up. You are here. That is something.', 'good', 'floating', 'system', NULL, 'clean', 1764892800000, 'system'),
('system-07', 'It is okay to miss people. It is okay to miss who you used to be.', 'bad', 'floating', 'system', NULL, 'clean', 1764892800000, 'system'),
('system-08', 'The ocean doesn''t ask who sent this. It just carries it. You can be that kind of honest here.', 'neutral', 'floating', 'system', NULL, 'clean', 1764892800000, 'system'),
('system-09', 'If today felt heavy, put some of it down. A bottle can hold more than you think.', 'bad', 'floating', 'system', NULL, 'clean', 1764892800000, 'system'),
('system-10', 'Look up tonight if you can. Same sky, same moon, for everyone who ever wrote a message like this.', 'good', 'floating', 'system', NULL, 'clean', 1764892800000, 'system'),
('system-11', 'Rest is not something you have to earn.', 'neutral', 'floating', 'system', NULL, 'clean', 1764892800000, 'system'),
('system-12', 'Whatever you are carrying, you have carried it this far. That says a lot about you.', 'good', 'floating', 'system', NULL, 'clean', 1764892800000, 'system');
