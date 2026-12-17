---
layout: layouts/base.njk
title: TukuBox, coming soon
seo_title: TukuBox, Tuku Buddies and Tuku Adventures. Coming soon
description: Something is hatching in Tuku’s nest. Join the waitlist for TukuBox, Tuku Buddies and Tuku Adventures, Hokopoko’s screen-free adventures launching in 2027.
permalink: /tukubox/
bodyClass: tuku-page
og_image: tuku.png
teasers:
  - name: TukuBox
    line: Tuku’s home on your shelf. Little hands in charge, no screen in sight.
  - name: Tuku Buddies
    line: Friends to collect, each with a world of their own.
  - name: Tuku Adventures
    line: Journeys that need a brave explorer. That’s your child.
---
<section class="band tuku-tease tall">
  <div class="in tease">
    <div>
      <p class="eyebrow">Coming in 2027</p>
      <h1>Something is hatching in Tuku’s nest</h1>
      <p class="lede">We’ve been building our most ambitious idea yet. It’s screen-free, it’s made for little hands and big imaginations, and Tuku can hardly keep it a secret. We can’t say much more. Yet.</p>
      {% set wl_name = "tukubox-waitlist" %}{% set wl_label = "Get early access" %}{% set wl_child = true %}{% include "partials/waitlist.njk" %}
    </div>
    {% include "partials/nest.njk" %}
  </div>
</section>
<section class="band">
  <div class="in">
    <ul class="teasers">
    {%- for t in teasers %}<li><span class="q">?</span><h2>{{ t.name }}</h2><p>{{ t.line }}</p></li>{% endfor %}
    </ul>
  </div>
</section>
<section class="band yellow">
  <div class="in two center-v">
    <div><h2>Why join the list?</h2>
      <ul class="ticks"><li>First families get first boxes, before anyone else.</li><li>A sneak peek at Tuku Buddies before launch.</li><li>A chance to help us test it with your child, if you’d like to.</li></ul></div>
    <div><p class="lede">One email when it’s ready. Maybe two, if Tuku can’t help it. Never spam.</p><a class="btn" href="#main">Join the waitlist</a></div>
  </div>
</section>
