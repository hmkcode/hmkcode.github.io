---
layout: post
title:  "Backpropagation Step by Step"
date:   2019-11-03 12:00:00
categories: ai
description: Backpropagation is a technique used for training neural network. There are many resources explaining the technique, but this post will explain backpropagation with concrete example in a very detailed colorful steps. 
pillar: curiosity
tags: [curiosity, neural-networks, backpropagation]
image: /images/ai/backpropagation-ai.jpg
image_alt: "Neural network backpropagation illustration"
---


<p style="text-align: justify;">
	
	<a href="{{ '/images/ai/backpropagation-ai.jpg' | relative_url }}">
		<img class="size-full wp-image-315 aligncenter" src="{{ '/images/ai/backpropagation-ai.jpg' | relative_url }}" alt="Neural network backpropagation illustration" />
	</a>
<p><strong>How does a neural network learn from its mistakes?</strong></p>

<p>Training a neural network involves making predictions, measuring errors, and adjusting weights to improve future predictions. At the heart of this process is <strong>backpropagation</strong>, an algorithm that calculates how the loss changes with respect to each weight in the network.</p>

<p>In this tutorial, we will build a simple neural network and walk through the training process step by step, using concrete numbers, visual explanations, and mathematical calculations.</p>

<p>By the end, you will understand how a neural network learns — one weight update at a time.</p>

</p>

> You can see visualization of the forward pass and backpropagation [here](https://hmkcode.com/netflow/). You can build your neural network using [**netflow.js**](https://github.com/hmkcode/netflow.js) 

## Overview

In this post, we will build a neural network with three layers:

- **Input** layer with two inputs neurons
- One **hidden** layer with two neurons 
- **Output** layer with a single neuron 

![android-tabs]({{ "/images/ai/nn1.png" | relative_url }})




## Weights, weights, weights

Neural network training is about finding weights that minimize prediction error. We usually start our training with a set of randomly generated weights.Then, backpropagation is used to update the weights in an attempt to correctly map arbitrary inputs to outputs.

Our initial weights will be as following:
`w1 = 0.11`, `w2 = 0.21`, `w3 = 0.12`, `w4 = 0.08`, `w5 = 0.14` and `w6 = 0.15`

![bp_weights]({{ "/images/ai/bp_weights.png" | relative_url }})

## Dataset

Our dataset has one sample with two inputs and one output. 

![dataset]({{ "/images/ai/bp_dataset.png" | relative_url }})

Our single sample is as following `inputs=[2, 3]` and `output=[1]`.

![training_sample]({{ "/images/ai/bp_sample.png" | relative_url }})

## Forward Pass

We will use given weights and inputs to predict the output. Inputs are multiplied by weights; the results are then passed forward to next layer. 

![bp_forward]({{ "/images/ai/bp_forward.png" | relative_url }})

## Calculating Error

Now, it's time to find out how our network performed by calculating the difference between the actual output and predicted one. It's clear that our network output, or **prediction**, is not even close to **actual output**. We can calculate the difference or the error as following.

![bp_error]({{ "/images/ai/bp_error.png" | relative_url }})

## Reducing Error

Our main goal of the training is to reduce the **error** or the difference between **prediction** and **actual output**. Since **actual output** is constant, "not changing", the only way to reduce the error is to change **prediction** value. The question now is, how to change **prediction** value?

By decomposing **prediction** into its basic elements we can find that **weights** are the variable elements affecting **prediction** value. In other words, in order to change **prediction** value, we need to change **weights** values. 

![bp_prediction_elements]({{ "/images/ai/bp_prediction_elements.png" | relative_url }})

> The question now is **how to change\update the weights value so that the error is reduced?**  
> The answer is **Backpropagation!**


## **Backpropagation**

**Backpropagation**,  short for "backward propagation of errors", is a mechanism used to update the **weights** using [gradient descent](https://en.wikipedia.org/wiki/Gradient_descent). It calculates the gradient of the error function with respect to the neural network's weights. The calculation proceeds backwards through the network.

> **Gradient descent** is an iterative optimization algorithm for finding the minimum of a function; in our case we want to minimize th error function. To find a local minimum of a function using gradient descent, one takes steps proportional to the negative of the gradient of the function at the current point. 

![bp_update_formula]({{ "/images/ai/bp_update_formula.png" | relative_url }})


For example, to update `w6`, we take the current `w6` and subtract the partial derivative of **error** function with respect to `w6`. Optionally, we multiply the derivative of the **error** function by a selected number to make sure that the new updated **weight** is minimizing the error function; this number is called ***learning rate***. 


![update w6]({{ "/images/ai/bp_w6_update.png" | relative_url }})

The derivation of the error function is evaluated by applying the chain rule as following

![finding partial derivative with respect to w6]({{ "/images/ai/bp_error_function_partial_derivative_w6.png" | relative_url }})

So to update `w6` we can apply the following formula

![bp_w6_update_closed_form.png]({{ "/images/ai/bp_w6_update_closed_form.png" | relative_url }})

Similarly, we can derive the update formula for `w5` and any other weights existing between the output and the hidden layer.

![bp_w5_update_closed_form.png]({{ "/images/ai/bp_w5_update_closed_form.png" | relative_url }})


However, when moving backward to update `w1`, `w2`, `w3` and `w4` existing between input and hidden layer, the partial derivative for the error function with respect to `w1`, for example, will be as following.

![finding partial derivative with respect to w1]({{ "/images/ai/bp_error_function_partial_derivative_w1.png" | relative_url }})

We can find the update formula for the remaining weights `w2`, `w3` and `w4` in the same way. 

In summary, the update formulas for all weights will be as following:

![bp_update_all_weights]({{ "/images/ai/bp_update_all_weights.png" | relative_url }})

We can rewrite the update formulas in matrices as following

![bp_update_all_weights_matrix]({{ "/images/ai/bp_update_all_weights_matrix.png" | relative_url }})

## Backward Pass

Using derived formulas we can find the new **weights**. 

> **Learning rate:** is a hyperparameter which means that we need to manually guess its value.

![bp_new_weights]({{ "/images/ai/bp_new_weights.png" | relative_url }})

Now, using the new **weights** we will repeat the forward passed

![bp_forward_2]({{ "/images/ai/bp_forward_2.png" | relative_url }})

We can notice that the **prediction** `0.26` is a little bit closer to **actual output** than the previously predicted one `0.191`. We can repeat the same process of backward and forward pass until **error** is close or equal to zero.

## Backpropagation Visualization

You can see visualization of the forward pass and backpropagation [here](https://hmkcode.com/netflow/).

You can build your neural network using [**netflow.js**](https://github.com/hmkcode/netflow.js) 


![netflow-sample]({{ "/images/ai/netflow-sample.gif" | relative_url }})




