-- Starter items written by the app (source = 'system'), so early visitors
-- don't find an empty shore. They wash up as sea creatures instead of bottles,
-- are labelled "written by the app, not a person", never expire, and each
-- device receives at most 3 of them. Seaweed carries the harder truths.
-- Safe to run again: INSERT OR REPLACE on fixed IDs.
INSERT OR REPLACE INTO bottles (id, message, mood, status, sender_device, sender_ip, moderation_flag, created_at, source, creature) VALUES
('system-01', 'Welcome to the shore. Anything shaped like a bottle comes from a real person, somewhere out there. Be gentle with what you find.', 'good', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'starfish'),
('system-02', 'You don''t have to have it all figured out today. Just this hour. Just this breath.', 'neutral', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'shell'),
('system-03', 'Some days the tide only goes out. It always comes back in.', 'bad', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'shell'),
('system-04', 'Somewhere tonight, someone is reading this and feeling a little less alone. Maybe that someone is you.', 'neutral', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'starfish'),
('system-05', 'Carrying your home on your back is tiring. Put it down for a minute. It will still be yours.', 'neutral', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'hermit'),
('system-06', 'Small wins count. You got up. You are here. That is something.', 'good', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'crab'),
('system-07', 'Nobody is coming to make that decision for you. You already know what it is.', 'bad', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'seaweed'),
('system-08', 'Going sideways is still going somewhere. Ask any crab.', 'good', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'crab'),
('system-09', 'Waiting for the perfect moment is often just a gentle way of saying no.', 'bad', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'seaweed'),
('system-10', 'Some people will not change. You can still choose how close you stand.', 'bad', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'seaweed'),
('system-11', 'Rest is not something you have to earn.', 'neutral', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'shell'),
('system-12', 'Outgrowing your shell is supposed to feel uncomfortable. That is how you know it is working.', 'neutral', 'floating', 'system', NULL, 'clean', 1764892800000, 'system', 'hermit');
